import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('offline safety', () => {
  test.skip(!email || !password, 'MYRTE_E2E_EMAIL and MYRTE_E2E_PASSWORD are required');

  test.beforeEach(async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
  });

  test('offline shell states that queued data is local rather than server-saved', async ({ page, context }) => {
    await page.goto('/semaine');
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => undefined);
    await expect(page.getByText(/Hors ligne|conservées sur cet appareil/i)).toBeVisible();
    await context.setOffline(false);
  });
  test('conflict points back to the affected session without offering a blind retry', async ({ page }) => {
    await page.goto('/semaine');

    const sessionId = '11111111-7777-4777-8777-111111111111';
    await page.evaluate(async ({ sessionId }) => {
      let userId: string | null = null;

      for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index);
        if (!key) continue;
        const raw = window.localStorage.getItem(key);
        if (!raw) continue;

        try {
          const parsed = JSON.parse(raw);
          const candidate = parsed?.user?.id;
          if (typeof candidate === 'string') {
            userId = candidate;
            break;
          }
        } catch {
          // Ignore unrelated localStorage values.
        }
      }

      if (!userId) throw new Error('e2e_authenticated_user_not_found');

      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('myrte-local');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
      });

      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction('mutations', 'readwrite');
        const store = transaction.objectStore('mutations');
        store.put({
          id: 'record_session_result:22222222-8888-4888-8888-222222222222',
          userId,
          kind: 'record_session_result',
          payload: {
            sessionId,
            expectedUpdatedAt: '2026-10-07T08:00:00.000Z',
            clientRequestId: '22222222-8888-4888-8888-222222222222',
            resultStatus: 'completed_as_planned',
            secondaryReasonIds: [],
          },
          status: 'conflict',
          attemptCount: 1,
          lastError: 'conflict',
          createdAt: '2026-10-07T08:00:00.000Z',
          updatedAt: '2026-10-07T08:01:00.000Z',
          expiresAt: '2099-10-14T08:00:00.000Z',
        });
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });

      db.close();
    }, { sessionId });

    await page.reload();

    await expect(page.getByText('Résultat de séance')).toBeVisible();
    await expect(page.getByText(/Myrte n’a rien écrasé/i)).toBeVisible();
    const reopen = page.getByRole('link', { name: 'Rouvrir la séance' });
    await expect(reopen).toHaveAttribute('href', `/seances/${sessionId}`);
    await expect(page.getByRole('button', { name: 'Réessayer' })).toHaveCount(0);
  });

});
