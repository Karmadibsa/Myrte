import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('offline weekly review already queued', () => {
  test.skip(!email || !password, 'Synthetic local E2E credentials required');

  test('reload cannot submit a second review while the first is in conflict', async ({ page }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/weekly_reviews'),
      (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    );
    let writes = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/submit_weekly_review'),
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

    await page.goto('/suivi/bilans');
    await expect(
      page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }),
    ).toBeEnabled();
    await page
      .getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?')
      .fill('Brouillon E2E en conflit hors ligne');
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(page.getByText('Brouillon de bilan enregistré sur cet appareil.')).toBeVisible();

    await localDatabaseReady(page);
    const queueId = await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open('myrte-local');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const draft = await new Promise<{
        userId: string;
        payload: { weekStart: string; clientRequestId: string };
      }>((resolve, reject) => {
        const tx = db.transaction('drafts', 'readonly');
        const req = tx.objectStore('drafts').getAll();
        req.onsuccess = () => {
          const item = req.result.find(
            (row) =>
              row.kind === 'weekly_review' &&
              row.payload?.reflection === 'Brouillon E2E en conflit hors ligne',
          );
          if (item) resolve(item);
          else reject(new Error('synthetic_weekly_draft_not_found'));
        };
        req.onerror = () => reject(req.error);
      });
      const id = 'submit_weekly_review:' + draft.userId + ':' + draft.payload.weekStart;
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('mutations', 'readwrite');
        tx.objectStore('mutations').put({
          id,
          userId: draft.userId,
          kind: 'submit_weekly_review',
          payload: {
            weekStart: draft.payload.weekStart,
            wantsChange: 'unsure',
            helpedOrComplicatedText: 'Bilan en attente E2E',
            expectedUpdatedAt: null,
            clientRequestId: draft.payload.clientRequestId,
          },
          status: 'conflict',
          attemptCount: 1,
          dispatchAttempted: true,
          uncertainServerOutcome: true,
          lastError: 'conflict',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
      db.close();
      return id;
    });

    try {
      await page.reload();
      await expect(
        page.getByText('Un bilan de cette semaine existe déjà sur cet appareil', { exact: false }),
      ).toBeVisible();
      await expect(page.getByRole('button', { name: /Enregistrer le bilan/ })).toBeDisabled();
      expect(writes).toBe(0);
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
      }, queueId);
    }

    await page.getByRole('button', { name: 'Vérifier l’état de ce bilan' }).click();
    await expect(page.getByRole('button', { name: /Enregistrer le bilan/ })).toBeEnabled();
    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Effacer le brouillon du bilan' }).click();
  });
});
