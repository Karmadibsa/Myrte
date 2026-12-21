import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('revision of a weekly review that never left this device', () => {
  test.skip(!email || !password, 'Synthetic local E2E credentials required');

  test('updates one pending offline row, without creating a direct server request', async ({
    page,
  }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/weekly_reviews'),
      (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    );
    let serverWrites = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/submit_weekly_review'),
      (route) => {
        serverWrites += 1;
        return route.abort('failed');
      },
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/suivi/bilans');

    await page
      .getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?')
      .fill('Avant la première synchronisation');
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
        payload: {
          weekStart: string;
          clientRequestId: string;
        };
      }>((resolve, reject) => {
        const tx = db.transaction('drafts', 'readonly');
        const req = tx.objectStore('drafts').getAll();
        req.onsuccess = () => {
          const match = req.result.find(
            (row) =>
              row.kind === 'weekly_review' &&
              row.payload?.reflection === 'Avant la première synchronisation',
          );
          if (match) resolve(match);
          else reject(new Error('synthetic_local_review_missing'));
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
            helpedOrComplicatedText: 'Avant la première synchronisation',
            expectedUpdatedAt: null,
            clientRequestId: draft.payload.clientRequestId,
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
      return id;
    });

    // Simulate navigator offline for this page without disrupting login or
    // the initial network catalog. No real weekly RPC is allowed by the route.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'onLine', {
        configurable: true,
        get: () => false,
      });
    });

    try {
      await page.reload();
      await expect(
        page.getByRole('button', { name: 'Mettre à jour le bilan local' }),
      ).toBeEnabled();
      await page
        .getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?')
        .fill('Nouvelle version, jamais envoyée au serveur');
      await page.getByLabel('Je ne sais pas encore').check();
      await page.getByRole('button', { name: 'Mettre à jour le bilan local' }).click();
      await expect(
        page.getByText('Bilan local mis à jour avant sa première synchronisation.'),
      ).toBeVisible();

      await localDatabaseReady(page);
      const snapshot = await page.evaluate(async (id) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('myrte-local');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        const mutation = await new Promise<{
          payload: {
            helpedOrComplicatedText: string;
          };
          dispatchAttempted: boolean;
          uncertainServerOutcome: boolean;
        }>((resolve, reject) => {
          const tx = db.transaction('mutations', 'readonly');
          const req = tx.objectStore('mutations').get(id);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        db.close();
        return mutation;
      }, queueId);
      expect(snapshot.payload.helpedOrComplicatedText).toBe(
        'Nouvelle version, jamais envoyée au serveur',
      );
      expect(snapshot.dispatchAttempted).toBe(false);
      expect(snapshot.uncertainServerOutcome).toBe(false);
      expect(serverWrites).toBe(0);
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
  });
});
