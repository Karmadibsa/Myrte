import { expect, test } from '@playwright/test';

const password = process.env.MYRTE_E2E_PASSWORD;
const firstEmail = process.env.MYRTE_E2E_EMAIL;
const secondEmail = 'ptest02@myrte.local';

test.describe('offline privacy across account transitions', () => {
  test.skip(!password || !firstEmail, 'Synthetic local E2E credentials required');

  test('purges prior account drafts and unsent operations before exposing the next account', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(firstEmail!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    // Insert synthetic local-only data; never contact the server for this row.
    await page.goto('/semaine');
    await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('myrte-local');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });

      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(['drafts', 'mutations'], 'readwrite');
        transaction.objectStore('drafts').put({
          id: 'synthetic-account-switch-draft',
          userId: 'synthetic-first-account',
          kind: 'planned_session',
          payload: { synthetic: true, note: 'SYNTHETIC-PRIVATE-FIRST-ACCOUNT' },
          updatedAt: new Date().toISOString(),
        });
        transaction.objectStore('mutations').put({
          id: 'synthetic-account-switch-mutation',
          userId: 'synthetic-first-account',
          kind: 'submit_weekly_review',
          payload: { synthetic: true },
          status: 'conflict',
          attemptCount: 1,
          lastError: 'conflict',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          expiresAt: '2099-10-14T00:00:00.000Z',
        });

        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
      db.close();
    });

    await page.goto('/profil');
    await page.getByRole('button', { name: 'Se déconnecter' }).click();
    await expect(page).toHaveURL(/\/connexion$/);

    // Immediate sign-in after sign-out must wait for IndexedDB cleanup.
    await page.getByLabel('Adresse e-mail').fill(secondEmail);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).toHaveURL(/\/accueil$/);

    const leftovers = await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('myrte-local');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const found = await new Promise<Array<unknown>>((resolve, reject) => {
        const transaction = db.transaction(['drafts', 'mutations'], 'readonly');
        const drafts = transaction.objectStore('drafts').get('synthetic-account-switch-draft');
        const mutations = transaction.objectStore('mutations').get('synthetic-account-switch-mutation');
        transaction.oncomplete = () => resolve([drafts.result, mutations.result]);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
      db.close();
      return found.filter(Boolean).length;
    });

    expect(leftovers).toBe(0);
    await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toBeVisible();
  });
});
