import { expect, test } from '@playwright/test';

const password = process.env.MYRTE_E2E_PASSWORD;
const email = 'ptest03@myrte.local';

test.describe('study participant space', () => {
  test.skip(!password, 'MYRTE_E2E_PASSWORD is required');

  test('shows participant context and requires explicit confirmation before withdrawal', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    await page.goto('/etude');
    await expect(page.getByRole('heading', { name: 'Étude' })).toBeVisible();
    await expect(page.getByText('PTEST03', { exact: true })).toBeVisible();
    await expect(page.getByText('En cours', { exact: true })).toBeVisible();
    await expect(page.getByText(
      'Vous pouvez quitter l’étude sans supprimer votre compte Myrte. Les étapes de recherche futures ne seront alors plus proposées.',
      { exact: true },
    )).toBeVisible();

    let dialogMessage = '';
    page.once('dialog', async (dialog) => {
      dialogMessage = dialog.message();
      await dialog.dismiss();
    });

    await page.getByRole('button', { name: 'Me retirer de l’étude' }).click();

    await expect.poll(() => dialogMessage).toContain('Votre compte Myrte ne sera pas supprimé.');
    await expect(page.getByText('En cours', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Me retirer de l’étude' })).toBeVisible();

    await page.goto('/profil');
    await expect(page.getByRole('heading', { name: 'Profil et repères' })).toBeVisible();
  });
});
