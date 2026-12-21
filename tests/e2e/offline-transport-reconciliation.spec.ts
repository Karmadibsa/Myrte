import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const requestId = 'a6666666-6666-4666-8666-666666666666';
const activityId = 'a7777777-7777-4777-8777-777777777777';
const mutationId = 'create_planned_session:' + requestId;

test.describe('transport error after offline RPC dispatch', () => {
  test.skip(!email || !password, 'Only synthetic local E2E accounts are supported');

  test('holds the same request for verification across reconnect and reload', async ({ page }) => {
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

    const firstExpiry = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
    await localDatabaseReady(page);
    await page.evaluate(
      async ({ mutationId, requestId, activityId, expiry }) => {
        let userId: string | null = null;
        for (let index = 0; index < localStorage.length; index += 1) {
          try {
            const raw = localStorage.getItem(localStorage.key(index) ?? '') ?? 'null';
            const candidate = JSON.parse(raw)?.user?.id;
            if (typeof candidate === 'string') {
              userId = candidate;
              break;
            }
          } catch {
            /* not a stored test session */
          }
        }
        if (!userId) throw new Error('synthetic_auth_required');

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
              status: 'pending',
              attemptCount: 0,
              dispatchAttempted: false,
              uncertainServerOutcome: false,
              actionRevision: 'synthetic-before-dispatch',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              expiresAt: expiry,
            });
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
          });
        } finally {
          db.close();
        }
        window.dispatchEvent(new Event('myrte:offline-queue-changed'));
      },
      { mutationId, requestId, activityId, expiry: firstExpiry },
    );

    try {
      const panel = page.getByRole('complementary', { name: 'État de synchronisation' });
      // La synchronisation est lancée automatiquement en ligne : la saisie arrive
      // directement à l'état « non confirmée », sans étape manuelle intermédiaire.
      await expect(
        panel.getByRole('button', { name: 'Vérifier cet enregistrement sur le serveur' }),
      ).toBeVisible();
      await expect(panel.getByRole('button', { name: 'Réessayer' })).toHaveCount(0);
      expect(writes).toBe(1);

      await localDatabaseReady(page);
      const stored = await page.evaluate(async (id) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('myrte-local');
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        try {
          return await new Promise<{
            status: string;
            lastError?: string;
            attemptCount: number;
            uncertainServerOutcome?: boolean;
            dispatchAttempted?: boolean;
            payload: { clientRequestId: string };
            expiresAt: string;
          }>((resolve, reject) => {
            const tx = db.transaction('mutations', 'readonly');
            const request = tx.objectStore('mutations').get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
        } finally {
          db.close();
        }
      }, mutationId);
      expect(stored.status).toBe('failed');
      expect(stored.lastError).toBe('rpc_unconfirmed');
      expect(stored.attemptCount).toBe(1);
      expect(stored.uncertainServerOutcome).toBe(true);
      expect(stored.dispatchAttempted).toBe(true);
      expect(stored.payload.clientRequestId).toBe(requestId);
      expect(stored.expiresAt).toBe(firstExpiry);

      await page.evaluate(() => window.dispatchEvent(new Event('online')));
      await page.reload();
      await expect(
        page.getByRole('button', { name: 'Vérifier cet enregistrement sur le serveur' }),
      ).toBeVisible();
      expect(writes).toBe(1);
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
