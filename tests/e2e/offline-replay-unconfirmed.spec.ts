import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const clientRequestId = '11111111-1111-4111-8111-111111111111';
const activityTypeId = '22222222-2222-4222-8222-222222222222';
const mutationId = 'create_planned_session:' + clientRequestId;

test.describe('offline replay response must confirm its write', () => {
  test.skip(!email || !password, 'Synthetic local E2E credentials required');

  test('HTTP 200 with null RPC body keeps the original operation for manual review', async ({
    page,
  }) => {
    let calls = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_planned_session'),
      (route) => {
        calls += 1;
        // Deliberately no actual write to the test database.
        return route.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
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
      async ({ mutationId, clientRequestId, activityTypeId }) => {
        let userId: string | null = null;
        for (let index = 0; index < localStorage.length; index += 1) {
          const raw = localStorage.getItem(localStorage.key(index) ?? '');
          try {
            const value = JSON.parse(raw ?? 'null')?.user?.id;
            if (typeof value === 'string') {
              userId = value;
              break;
            }
          } catch {
            /* Unrelated storage entry. */
          }
        }
        if (!userId) throw new Error('synthetic_auth_session_not_found');

        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('myrte-local');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction('mutations', 'readwrite');
          tx.objectStore('mutations').put({
            id: mutationId,
            userId,
            kind: 'create_planned_session',
            payload: {
              activityTypeId,
              clientRequestId,
              planningPrecision: 'date',
              plannedDate: '2026-10-15',
            },
            status: 'pending',
            attemptCount: 0,
            dispatchAttempted: false,
            uncertainServerOutcome: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 86400000).toISOString(),
          });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        });
        db.close();
      },
      { mutationId, clientRequestId, activityTypeId },
    );

    try {
      await page.evaluate(() => window.dispatchEvent(new Event('myrte:offline-queue-changed')));
      const syncStatus = page.getByRole('complementary', { name: 'État de synchronisation' });
      // La synchronisation est lancée automatiquement en ligne : la saisie arrive
      // directement à l'état « non confirmée », sans étape manuelle intermédiaire.

      await expect(
        syncStatus.getByText('Myrte n’a pas pu confirmer que cette saisie a été enregistrée', {
          exact: false,
        }),
      ).toBeVisible();
      await expect(syncStatus.getByRole('button', { name: 'Réessayer' })).toHaveCount(0);
      expect(calls).toBe(1);

      await localDatabaseReady(page);
      const item = await page.evaluate(async (id) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('myrte-local');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        const row = await new Promise<
          | {
              status: string;
              lastError?: string;
              attemptCount: number;
              payload: { clientRequestId: string };
            }
          | undefined
        >((resolve, reject) => {
          const tx = db.transaction('mutations', 'readonly');
          const req = tx.objectStore('mutations').get(id);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        db.close();
        return row;
      }, mutationId);
      expect(item?.status).toBe('failed');
      expect(item?.lastError).toBe('rpc_unconfirmed');
      expect(item?.attemptCount).toBe(1);
      expect(item?.payload.clientRequestId).toBe(clientRequestId);
    } finally {
      await localDatabaseReady(page);
      await page.evaluate(async (id) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('myrte-local');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction('mutations', 'readwrite');
          tx.objectStore('mutations').delete(id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        });
        db.close();
      }, mutationId);
    }
  });
});
