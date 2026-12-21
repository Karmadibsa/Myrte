import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const requestId = '85555555-5555-4555-8555-555555555555';
const activityId = '86666666-6666-4666-8666-666666666666';
const mutationId = 'create_planned_session:' + requestId;

test.describe('legacy uncertain offline attempts must not replay', () => {
  test.skip(!email || !password, 'Only synthetic local E2E credentials are supported');

  test('migrates a pending uncertain request to manual verification with zero new RPCs', async ({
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

    await localDatabaseReady(page);
    await page.evaluate(
      async ({ mutationId, requestId, activityId }) => {
        let userId: string | null = null;
        for (let index = 0; index < localStorage.length; index += 1) {
          try {
            const raw = localStorage.getItem(localStorage.key(index) ?? '') ?? 'null';
            const id = JSON.parse(raw)?.user?.id;
            if (typeof id === 'string') {
              userId = id;
              break;
            }
          } catch {
            /* unrelated storage record */
          }
        }
        if (!userId) throw new Error('synthetic_auth_account_missing');
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('myrte-local');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        try {
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction('mutations', 'readwrite');
            tx.objectStore('mutations').put({
              id: mutationId,
              userId,
              kind: 'create_planned_session',
              payload: {
                activityTypeId: activityId,
                clientRequestId: requestId,
                planningPrecision: 'date',
                plannedDate: '2026-10-16',
              },
              // Historical version: explicit rescue was incorrectly pending.
              status: 'pending',
              uncertainServerOutcome: true,
              dispatchAttempted: true,
              attemptCount: 0,
              actionRevision: 'historical-version',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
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
      const status = page.getByRole('complementary', { name: 'État de synchronisation' });
      // La synchronisation est lancée automatiquement en ligne : la saisie arrive
      // directement à l'état « non confirmée », sans étape manuelle intermédiaire.
      await expect(
        status.getByRole('button', { name: 'Vérifier cet enregistrement sur le serveur' }),
      ).toBeVisible();
      await expect(status.getByRole('button', { name: 'Réessayer' })).toHaveCount(0);
      expect(writes).toBe(0);

      await localDatabaseReady(page);
      const row = await page.evaluate(async (id) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('myrte-local');
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        try {
          return await new Promise<{
            status: string;
            lastError: string;
            payload: { clientRequestId: string };
            expiresAt: string;
            actionRevision: string;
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
      expect(row.status).toBe('failed');
      expect(row.lastError).toBe('rpc_unconfirmed');
      expect(row.payload.clientRequestId).toBe(requestId);
      expect(row.actionRevision).not.toBe('historical-version');
      expect(new Date(row.expiresAt).getTime()).toBeGreaterThan(Date.now());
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
