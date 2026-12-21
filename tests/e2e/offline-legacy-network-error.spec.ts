import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const requestId = 'b9999999-9999-4999-8999-999999999999';
const mutationId = 'create_planned_session:' + requestId;

test.describe('legacy network failure quarantines without a second request', () => {
  test.skip(!email || !password, 'Only synthetic local E2E credentials are supported');

  test('old failed network row becomes read-only and keeps its request ID', async ({ page }) => {
    let replayCount = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_planned_session'),
      (route) => {
        replayCount += 1;
        return route.abort('failed');
      },
    );
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/semaine');

    const expiry = new Date(Date.now() + 36 * 60 * 60 * 1000).toISOString();
    await localDatabaseReady(page);
    await page.evaluate(
      async ({ id, requestId, expiry }) => {
        let account: string | null = null;
        for (let index = 0; index < localStorage.length; index += 1) {
          try {
            const item = JSON.parse(localStorage.getItem(localStorage.key(index) ?? '') ?? 'null');
            if (typeof item?.user?.id === 'string') {
              account = item.user.id;
              break;
            }
          } catch {
            /* unrelated browser data */
          }
        }
        if (!account) throw new Error('synthetic_account_unavailable');
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('myrte-local');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        try {
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction('mutations', 'readwrite');
            tx.objectStore('mutations').put({
              id,
              userId: account,
              kind: 'create_planned_session',
              payload: {
                clientRequestId: requestId,
                activityTypeId: 'b8888888-8888-4888-8888-888888888888',
                planningPrecision: 'date',
                plannedDate: '2026-10-16',
              },
              status: 'failed',
              attemptCount: 2,
              lastError: 'network_error',
              dispatchAttempted: true,
              uncertainServerOutcome: false,
              actionRevision: 'old-legacy-error',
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
      { id: mutationId, requestId, expiry },
    );

    try {
      const panel = page.getByRole('complementary', { name: 'État de synchronisation' });
      await expect(
        panel.getByRole('button', { name: 'Vérifier cet enregistrement sur le serveur' }),
      ).toBeVisible();
      await expect(panel.getByRole('button', { name: 'Réessayer' })).toHaveCount(0);
      expect(replayCount).toBe(0);
      await localDatabaseReady(page);
      const row = await page.evaluate(async (id) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('myrte-local');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        try {
          return await new Promise<{
            status: string;
            lastError?: string;
            actionRevision?: string;
            expiresAt: string;
            payload: { clientRequestId: string };
          }>((resolve, reject) => {
            const request = db
              .transaction('mutations', 'readonly')
              .objectStore('mutations')
              .get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
        } finally {
          db.close();
        }
      }, mutationId);
      expect(row.status).toBe('failed');
      expect(row.lastError).toBe('rpc_unconfirmed');
      expect(row.actionRevision).not.toBe('old-legacy-error');
      expect(row.payload.clientRequestId).toBe(requestId);
      expect(row.expiresAt).toBe(expiry);
      await page.evaluate(() => window.dispatchEvent(new Event('online')));
      expect(replayCount).toBe(0);
    } finally {
      await localDatabaseReady(page);
      await page.evaluate(async (id) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('myrte-local');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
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
