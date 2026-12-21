import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('onboarding draft multi-tab safety', () => {
  test.skip(!email || !password, 'Requires a synthetic local E2E account');

  test('protects the most recent local answers and requires an explicit reload', async ({
    page,
    context,
  }) => {
    // Keep the test independent from the real server onboarding state. No
    // profile completion or account update is sent by this scenario.
    await context.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({ onboarding_completed_at: null }),
        }),
    );

    let completed = 0;
    await context.route(
      (url) => url.pathname.endsWith('/rpc/complete_onboarding'),
      (route) => {
        completed += 1;
        return route.abort('failed');
      },
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    const otherTab = await context.newPage();
    try {
      await Promise.all([page.goto('/onboarding'), otherTab.goto('/onboarding')]);
      await expect(page.getByLabel('Nom ou pseudo')).toBeVisible();
      await expect(otherTab.getByLabel('Nom ou pseudo')).toBeVisible();

      await page.getByLabel('Nom ou pseudo').fill('Version onglet A');
      await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
      await expect(page.getByText('Brouillon enregistré sur cet appareil.')).toBeVisible();

      // A notification with no private payload reaches the other tab.
      // Conflict must be detected before B edits or sends any data.
      await expect(
        otherTab.getByText(/Ce brouillon local a changé dans un autre onglet/),
      ).toBeVisible();
      await expect(otherTab.getByRole('button', { name: 'Continuer' })).toBeDisabled();

      await otherTab.getByLabel('Nom ou pseudo').fill('Version onglet B');
      // The debounced autosave may report the conflict before a user can
      // click the explicit save control. Both paths must block the stale tab.
      const staleSave = otherTab.getByRole('button', {
        name: 'Enregistrer le brouillon maintenant',
      });
      if (await staleSave.isEnabled()) await staleSave.click();
      await expect(
        otherTab.getByText(/Ce brouillon local a changé dans un autre onglet/),
      ).toBeVisible();
      await expect(otherTab.getByRole('button', { name: 'Continuer' })).toBeDisabled();
      await expect(
        otherTab.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }),
      ).toBeDisabled();
      expect(completed).toBe(0);

      otherTab.once('dialog', (dialog) => dialog.accept());
      await otherTab
        .getByRole('button', { name: 'Recharger le brouillon de cet appareil' })
        .click();
      await expect(otherTab.getByLabel('Nom ou pseudo')).toHaveValue('Version onglet A');
      await expect(otherTab.getByRole('button', { name: 'Continuer' })).toBeEnabled();

      await otherTab.getByLabel('Nom ou pseudo').fill('Version onglet B après rechargement');
      await otherTab.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
      await expect(otherTab.getByText('Brouillon enregistré sur cet appareil.')).toBeVisible();

      // The first tab must already know it is stale without another click.
      await expect(
        page.getByText(/Ce brouillon local a changé dans un autre onglet/),
      ).toBeVisible();
      await expect(page.getByRole('button', { name: 'Continuer' })).toBeDisabled();

      // The initial editor is now stale, too. Neither tab may overwrite the
      // other's newer submission before deliberately reading the local copy.
      await page.getByLabel('Nom ou pseudo').fill('Ancienne version onglet A');
      const oldSave = page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' });
      if (await oldSave.isEnabled()) await oldSave.click();
      await expect(
        page.getByText(/Ce brouillon local a changé dans un autre onglet/),
      ).toBeVisible();
      expect(completed).toBe(0);
    } finally {
      await otherTab.close();
      await localDatabaseReady(page);
      await page.evaluate(async () => {
        const request = indexedDB.open('myrte-local');
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        try {
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction('drafts', 'readwrite');
            const drafts = tx.objectStore('drafts');
            const all = drafts.getAll();
            all.onsuccess = () => {
              for (const draft of all.result) {
                if (draft.kind === 'onboarding') drafts.delete(draft.id);
              }
            };
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
          });
        } finally {
          db.close();
        }
      });
    }
  });
});
