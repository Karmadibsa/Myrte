import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const syntheticId = 'synthetic-storage-only-queue-notification';

test.describe('offline queue changes reach a tab without BroadcastChannel', () => {
  test.skip(!email || !password, 'Synthetic local E2E credentials required');

  test('storage pulse updates and clears the queue warning without showing a private payload', async ({
    page,
    context,
  }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/semaine');

    // Different tabs can have different browser API capabilities.
    // Disable the channel only in the receiving tab, before app startup.
    const receiver = await context.newPage();
    await receiver.addInitScript(() => {
      Object.defineProperty(window, 'BroadcastChannel', {
        configurable: true,
        value: undefined,
      });
    });
    await receiver.goto('/semaine');
    await expect(receiver.getByRole('heading', { name: 'Ma semaine' })).toBeVisible();

    const sender = async (mode: 'create' | 'remove') => {
      await localDatabaseReady(page);
      await page.evaluate(
        async ({ id, mode }) => {
          let userId: string | null = null;
          for (let i = 0; i < localStorage.length; i += 1) {
            try {
              const item = JSON.parse(localStorage.getItem(localStorage.key(i) ?? '') ?? 'null');
              if (typeof item?.user?.id === 'string') {
                userId = item.user.id;
                break;
              }
            } catch {
              /* Not an authentication entry. */
            }
          }
          if (!userId) throw new Error('synthetic_session_required');

          const db = await new Promise<IDBDatabase>((resolve, reject) => {
            const req = indexedDB.open('myrte-local');
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
          });
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction('mutations', 'readwrite');
            const table = tx.objectStore('mutations');
            if (mode === 'create') {
              table.put({
                id,
                userId,
                kind: 'create_planned_session',
                payload: { privateNote: 'DO-NOT-EXPOSE-SYNTHETIC-NOTE' },
                status: 'conflict',
                lastError: 'conflict',
                attemptCount: 1,
                dispatchAttempted: true,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                expiresAt: new Date(Date.now() + 3 * 86400000).toISOString(),
              });
            } else {
              table.delete(id);
            }
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
          });
          db.close();

          // Exercise the actual StorageEvent receiver, not just a synthetic
          // event in the same tab. The source unit test covers dual publishing.
          localStorage.setItem('myrte:offline-queue-pulse-v1', crypto.randomUUID());
        },
        { id: syntheticId, mode },
      );
    };

    try {
      await sender('create');
      const status = receiver.getByRole('complementary', { name: 'État de synchronisation' });
      await expect(status.getByText(/demande votre attention/)).toBeVisible();
      await expect(status.getByText('Création de séance')).toBeVisible();
      await expect(status.getByText('DO-NOT-EXPOSE-SYNTHETIC-NOTE')).toHaveCount(0);
      // Deleting from the actual Myrte queue UI calls
      // discardOfflineMutation -> notifyLocalQueueChanged. This exercises the
      // real dual publisher (sender has BroadcastChannel) AND the receiver
      // that relies on StorageEvent only, without a hand-written delete pulse.
      await page.evaluate(() => {
        window.dispatchEvent(new Event('myrte:offline-queue-changed'));
      });
      const senderStatus = page.getByRole('complementary', { name: 'État de synchronisation' });
      await expect(
        senderStatus.getByRole('button', { name: 'Retirer la saisie locale' }),
      ).toBeVisible();
      page.once('dialog', async (dialog) => {
        await dialog.accept();
      });
      await senderStatus.getByRole('button', { name: 'Retirer la saisie locale' }).click();
      await expect(status).toHaveCount(0);
    } finally {
      await sender('remove');
      await receiver.close();
    }
  });
});
