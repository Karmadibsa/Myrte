import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const requestId = '93333333-3333-4333-8333-333333333333';
const activityId = '94444444-4444-4444-8444-444444444444';
const mutationId = 'create_planned_session:' + requestId;

test.describe('stale in-flight request recovery is read-only', () => {
  test.skip(!email || !password, 'Only synthetic local E2E credentials are supported');

  test('an abandoned syncing claim requires verification and never sends another RPC', async ({
    page,
  }) => {
    let writes = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_planned_session'),
      (route) => {
        writes += 1;
        return route.abort('failed');
      },
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/semaine');
    await expect(page.getByRole('heading', { name: 'Ma semaine' })).toBeVisible();
    // La base locale est créée par l'application : on attend que le magasin existe.
    await page.waitForFunction(async () => {
      const db = await new Promise<IDBDatabase | null>((resolve) => {
        const request = indexedDB.open('myrte-local');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => resolve(null);
      });
      if (!db) return false;
      const ready = db.objectStoreNames.contains('mutations');
      db.close();
      return ready;
    });

    await localDatabaseReady(page);
    await page.evaluate(
      async ({ mutationId, requestId, activityId }) => {
        let userId: string | null = null;
        for (let index = 0; index < localStorage.length; index += 1) {
          try {
            const session = JSON.parse(
              localStorage.getItem(localStorage.key(index) ?? '') ?? 'null',
            );
            if (typeof session?.user?.id === 'string') {
              userId = session.user.id;
              break;
            }
          } catch {
            /* unrelated browser storage */
          }
        }
        if (!userId) throw new Error('synthetic_account_not_found');

        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('myrte-local');
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        try {
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction('mutations', 'readwrite');
            tx.objectStore('mutations').put({
              id: mutationId,
              userId,
              kind: 'create_planned_session',
              payload: {
                clientRequestId: requestId,
                activityTypeId: activityId,
                planningPrecision: 'date',
                plannedDate: '2026-10-16',
              },
              status: 'syncing',
              claimToken: 'synthetic-crashed-claim',
              dispatchAttempted: true,
              attemptCount: 0,
              actionRevision: 'synthetic-old-revision',
              createdAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
              updatedAt: new Date(Date.now() - 31 * 60 * 1000).toISOString(),
              expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
            });
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
          });
        } finally {
          db.close();
        }
      },
      { mutationId, requestId, activityId },
    );

    try {
      await page.evaluate(() => window.dispatchEvent(new Event('myrte:offline-queue-changed')));
      const panel = page.getByRole('complementary', { name: 'État de synchronisation' });
      // La synchronisation en ligne est automatique, mais selon le moment où la ligne est
      // lue, elle peut n'être proposée que via « Synchroniser maintenant » : dans les deux
      // cas la ligne périmée doit aboutir à « non confirmée », sans nouvel envoi.
      const verify = panel.getByRole('button', {
        name: 'Vérifier cet enregistrement sur le serveur',
      });
      const syncNow = panel.getByRole('button', { name: 'Synchroniser maintenant' });
      await expect(verify.or(syncNow)).toBeVisible({ timeout: 20_000 });
      if (await syncNow.isVisible()) await syncNow.click();
      await expect(verify).toBeVisible({ timeout: 20_000 });
      await expect(panel.getByText(/Myrte n’a pas pu confirmer/)).toBeVisible();
      await expect(panel.getByRole('button', { name: 'Réessayer' })).toHaveCount(0);
      expect(writes).toBe(0);

      await localDatabaseReady(page);
      const recovered = await page.evaluate(async (id) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('myrte-local');
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        const row = await new Promise<{
          status: string;
          lastError: string;
          attemptCount: number;
          claimToken?: string;
          uncertainServerOutcome?: boolean;
          payload: { clientRequestId: string };
        }>((resolve, reject) => {
          const tx = db.transaction('mutations', 'readonly');
          const request = tx.objectStore('mutations').get(id);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        db.close();
        return row;
      }, mutationId);
      expect(recovered.status).toBe('failed');
      expect(recovered.lastError).toBe('rpc_unconfirmed');
      expect(recovered.attemptCount).toBe(1);
      expect(recovered.claimToken).toBeUndefined();
      expect(recovered.uncertainServerOutcome).toBe(true);
      expect(recovered.payload.clientRequestId).toBe(requestId);
    } finally {
      await localDatabaseReady(page);
      await page.evaluate(async (id) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('myrte-local');
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        try {
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction('mutations', 'readwrite');
            tx.objectStore('mutations').delete(id);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
          });
        } finally {
          db.close();
        }
      }, mutationId);
    }
  });
});
