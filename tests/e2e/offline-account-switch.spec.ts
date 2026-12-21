import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const password = process.env.MYRTE_E2E_PASSWORD;
const firstEmail = process.env.MYRTE_E2E_EMAIL;
const secondEmail = 'ptest02@myrte.local';

test.describe('offline privacy across account transitions', () => {
  test.skip(!password || !firstEmail, 'Synthetic local E2E credentials required');

  test('broadcasts a logout purge to an already open second tab', async ({ page, context }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(firstEmail!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    const otherTab = await context.newPage();
    await otherTab.goto('/semaine');
    await expect(otherTab.getByRole('heading', { name: 'Ma semaine' })).toBeVisible();

    await localDatabaseReady(otherTab);
    await otherTab.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('myrte-local');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('drafts', 'readwrite');
        tx.objectStore('drafts').put({
          id: 'synthetic-cross-tab-draft',
          userId: 'synthetic-first-account',
          kind: 'planned_session',
          payload: { marker: 'FAKE-PRIVATE-TEXT-MUST-PURGE' },
          updatedAt: new Date().toISOString(),
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
      db.close();
    });

    await page.goto('/reglages');
    await page.getByRole('button', { name: 'Se déconnecter' }).click();
    await expect(page).toHaveURL(/\/connexion$/);

    await expect
      .poll(() =>
        otherTab.evaluate(async () => {
          const db = await new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open('myrte-local');
            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
          });
          const found = await new Promise<unknown>((resolve, reject) => {
            const tx = db.transaction('drafts', 'readonly');
            const request = tx.objectStore('drafts').get('synthetic-cross-tab-draft');
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
          db.close();
          return found == null;
        }),
      )
      .toBe(true);
    await otherTab.close();
  });

  test('purges prior account drafts and unsent operations before exposing the next account', async ({
    page,
  }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(firstEmail!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    // Insert synthetic local-only data; never contact the server for this row.
    await page.goto('/semaine');
    await localDatabaseReady(page);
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

    await page.goto('/reglages');
    await page.getByRole('button', { name: 'Se déconnecter' }).click();
    await expect(page).toHaveURL(/\/connexion$/);

    // Immediate sign-in after sign-out must wait for IndexedDB cleanup.
    await page.getByLabel('Adresse e-mail').fill(secondEmail);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).toHaveURL(/\/accueil$/);

    await localDatabaseReady(page);
    const leftovers = await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('myrte-local');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const found = await new Promise<Array<unknown>>((resolve, reject) => {
        const transaction = db.transaction(['drafts', 'mutations'], 'readonly');
        const drafts = transaction.objectStore('drafts').get('synthetic-account-switch-draft');
        const mutations = transaction
          .objectStore('mutations')
          .get('synthetic-account-switch-mutation');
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
