import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('onboarding after immediate submit and a lost server response', () => {
  test.skip(!email || !password, 'Requires synthetic local E2E credentials');

  test('retains the last edited answers even if the debounce has not fired', async ({ page }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({ onboarding_completed_at: null }),
        }),
    );

    let attemptedCompletions = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/complete_onboarding'),
      (route) => {
        attemptedCompletions += 1;
        // Never change a real server profile during this synthetic test.
        return route.abort('failed');
      },
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/onboarding');
    await expect(page.getByLabel('Nom ou pseudo')).toBeVisible();

    try {
      // Click immediately: no wait for the 200 ms local autosave debounce.
      await page.getByLabel('Nom ou pseudo').fill('Essai immédiat synthétique');
      await page.getByRole('radio', { name: 'Ma pratique est irrégulière' }).check();
      await page.getByRole('button', { name: 'Continuer' }).click();
      await page.getByRole('button', { name: 'Continuer' }).click();
      await page.getByLabel('Minimum réaliste de séances/semaine').fill('1');
      await page.getByLabel('Rythme normal souhaité').fill('2');
      await page.getByRole('button', { name: 'Continuer' }).click();
      await page.getByRole('button', { name: 'Terminer' }).click();
      await expect.poll(() => attemptedCompletions).toBe(1);
      await expect(page).toHaveURL(/\/onboarding$/);

      await page.reload();
      await expect(page.getByLabel('Nom ou pseudo')).toHaveValue('Essai immédiat synthétique');
      await expect(
        page.getByText('Votre brouillon a été récupéré sur cet appareil.'),
      ).toBeVisible();
    } finally {
      await localDatabaseReady(page);
      await page.evaluate(async () => {
        const open = indexedDB.open('myrte-local');
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          open.onsuccess = () => resolve(open.result);
          open.onerror = () => reject(open.error);
        });
        try {
          await new Promise<void>((resolve, reject) => {
            const transaction = db.transaction('drafts', 'readwrite');
            const store = transaction.objectStore('drafts');
            const all = store.getAll();
            all.onsuccess = () => {
              for (const row of all.result) {
                if (row.kind === 'onboarding') store.delete(row.id);
              }
            };
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
          });
        } finally {
          db.close();
        }
      });
    }
  });
});
