import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const mutationId = 'synthetic-queue-change-tab-notification';

test.describe('queue invalidation between browser tabs', () => {
  test.skip(!email || !password, 'Synthetic E2E account required');

  test('another tab sees pending and removed queue entries without receiving private payloads', async ({
    page,
    context,
  }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    const tabB = await context.newPage();
    await Promise.all([page.goto('/semaine'), tabB.goto('/semaine')]);
    await expect(tabB.getByRole('heading', { name: /semaine/i }).first()).toBeVisible();

    await localDatabaseReady(page);
    await page.evaluate(async (id) => {
      let userId: string | null = null;
      for (let i = 0; i < localStorage.length; i += 1) {
        try {
          const data = JSON.parse(localStorage.getItem(localStorage.key(i) ?? '') ?? 'null');
          if (typeof data?.user?.id === 'string') {
            userId = data.user.id;
            break;
          }
        } catch {
          /* Not an auth entry. */
        }
      }
      if (!userId) throw new Error('synthetic_auth_session_required');
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open('myrte-local');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('mutations', 'readwrite');
        tx.objectStore('mutations').put({
          id,
          userId,
          kind: 'create_planned_session',
          payload: { synthetic: true },
          status: 'failed',
          lastError: 'offline_mutation_replay_failed',
          attemptCount: 1,
          dispatchAttempted: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      const channel = new BroadcastChannel('myrte-offline-queue-v1');
      channel.postMessage('changed');
      channel.close();
    }, mutationId);

    try {
      const bStatus = tabB.getByRole('complementary', { name: 'État de synchronisation' });
      await expect(bStatus.getByText(/demande votre attention/)).toBeVisible();
      await expect(bStatus.getByText('Création de séance')).toBeVisible();
      // The UI never displays synthetic private payload fields.
      await expect(bStatus.getByText('synthetic', { exact: false })).toHaveCount(0);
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
        const channel = new BroadcastChannel('myrte-offline-queue-v1');
        channel.postMessage('changed');
        channel.close();
      }, mutationId);
    }

    await expect(tabB.getByRole('complementary', { name: 'État de synchronisation' })).toHaveCount(
      0,
    );
    await tabB.close();
  });
});
