import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const syntheticId = 'synthetic-stale-queue-action';

test.describe('offline queue actions must target the shown revision', () => {
  test.skip(!email || !password, 'Synthetic local E2E account required');

  test('does not delete an operation that another tab updated after the dialog appeared', async ({
    page,
    context,
  }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/semaine');

    await localDatabaseReady(page);
    await page.evaluate(async (id) => {
      let userId: string | null = null;
      for (let i = 0; i < localStorage.length; i++) {
        try {
          const value = JSON.parse(localStorage.getItem(localStorage.key(i) ?? '') ?? 'null')?.user
            ?.id;
          if (typeof value === 'string') {
            userId = value;
            break;
          }
        } catch {
          /* unrelated entry */
        }
      }
      if (!userId) throw new Error('synthetic_auth_required');
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('myrte-local');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('mutations', 'readwrite');
        tx.objectStore('mutations').put({
          id,
          userId,
          kind: 'submit_weekly_review',
          payload: { privateSyntheticText: 'NE_PAS_AFFICHER' },
          status: 'conflict',
          attemptCount: 1,
          lastError: 'conflict',
          actionRevision: 'version-a',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    }, syntheticId);
    try {
      await page.evaluate(() => window.dispatchEvent(new Event('myrte:offline-queue-changed')));
      const panel = page.getByRole('complementary', { name: 'État de synchronisation' });
      await expect(panel.getByRole('button', { name: 'Retirer la saisie locale' })).toBeVisible();

      // Simulate another tab committing a new revision while the confirmation dialog of
      // this tab is already open: the write happens in a second page of the same origin,
      // during the dialog, so this panel cannot refresh (focus, visibility) before the
      // user confirms its already-visible old action.
      const otherTab = await context.newPage();
      await otherTab.goto('/connexion');
      page.once('dialog', async (dialog) => {
        await localDatabaseReady(otherTab);
        await otherTab.evaluate(async (id) => {
          const db = await new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open('myrte-local');
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction('mutations', 'readwrite');
            const table = tx.objectStore('mutations');
            const request = table.get(id);
            request.onsuccess = () => {
              table.put({
                ...request.result,
                actionRevision: 'version-b',
                updatedAt: new Date(Date.now() + 1000).toISOString(),
              });
            };
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          });
          db.close();
        }, syntheticId);
        await dialog.accept();
      });
      await panel.getByRole('button', { name: 'Retirer la saisie locale' }).click();
      await otherTab.close();

      await localDatabaseReady(page);
      const stillThere = await page.evaluate(async (id) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('myrte-local');
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        const value = await new Promise<{ actionRevision: string } | undefined>(
          (resolve, reject) => {
            const tx = db.transaction('mutations', 'readonly');
            const request = tx.objectStore('mutations').get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          },
        );
        db.close();
        return value;
      }, syntheticId);
      expect(stillThere?.actionRevision).toBe('version-b');
      await expect(
        panel.getByText('Cette saisie a changé dans un autre onglet', { exact: false }),
      ).toBeVisible();
    } finally {
      await localDatabaseReady(page);
      await page.evaluate(async (id) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('myrte-local');
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction('mutations', 'readwrite');
          tx.objectStore('mutations').delete(id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        db.close();
      }, syntheticId);
    }
  });
});
