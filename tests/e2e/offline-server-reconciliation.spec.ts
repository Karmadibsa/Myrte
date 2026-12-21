import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const requestId = '11111111-1111-4111-8111-111111111111';
const sessionId = '22222222-2222-4222-8222-222222222222';
const activityId = '33333333-3333-4333-8333-333333333333';
const mutationId = 'create_planned_session:' + requestId;

test.describe('read-only confirmation of an ambiguous offline request', () => {
  test.skip(!email || !password, 'Local synthetic E2E account required');

  test('finds matching server evidence without replay or silent local deletion', async ({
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
        for (let i = 0; i < localStorage.length; i++) {
          const raw = localStorage.getItem(localStorage.key(i) ?? '');
          try {
            const id = JSON.parse(raw ?? 'null')?.user?.id;
            if (typeof id === 'string') {
              userId = id;
              break;
            }
          } catch {
            /* unrelated local key */
          }
        }
        if (!userId) throw Error('synthetic_user_id_required');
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
              activityTypeId: activityId,
              clientRequestId: requestId,
              planningPrecision: 'date',
              plannedDate: '2026-10-15',
            },
            status: 'failed',
            attemptCount: 1,
            lastError: 'rpc_unconfirmed',
            dispatchAttempted: true,
            uncertainServerOutcome: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 86400000).toISOString(),
          });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        db.close();
      },
      { mutationId, requestId, activityId },
    );

    await page.route(
      (url) =>
        url.pathname.endsWith('/rest/v1/sessions') &&
        url.searchParams.get('client_request_id') === 'eq.' + requestId,
      async (route) => {
        const userId = await page.evaluate(() => {
          for (let i = 0; i < localStorage.length; i++) {
            try {
              const id = JSON.parse(localStorage.getItem(localStorage.key(i) ?? '') ?? 'null')?.user
                ?.id;
              if (typeof id === 'string') return id as string;
            } catch {
              /* ignore */
            }
          }
          return null;
        });
        return route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({
            id: sessionId,
            user_id: userId,
            origin: 'planned',
            client_request_id: requestId,
          }),
        });
      },
    );

    try {
      await page.evaluate(() => window.dispatchEvent(new Event('myrte:offline-queue-changed')));
      const status = page.getByRole('complementary', { name: 'État de synchronisation' });
      await expect(
        status.getByRole('button', { name: 'Vérifier cet enregistrement sur le serveur' }),
      ).toBeVisible();
      await status
        .getByRole('button', { name: 'Vérifier cet enregistrement sur le serveur' })
        .click();
      await expect(
        status.getByText('La même tentative est présente sur le serveur', { exact: false }),
      ).toBeVisible();
      expect(writes).toBe(0);
      await localDatabaseReady(page);
      const local = await page.evaluate(async (id) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('myrte-local');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        const row = await new Promise<unknown>((resolve, reject) => {
          const req = db.transaction('mutations', 'readonly').objectStore('mutations').get(id);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        db.close();
        return row;
      }, mutationId);
      expect(local).toBeTruthy();
      await expect(status.getByRole('button', { name: 'Retirer la saisie locale' })).toBeVisible();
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
        });
        db.close();
      }, mutationId);
    }
  });
});
