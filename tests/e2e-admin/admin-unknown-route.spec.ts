import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_ADMIN_E2E_EMAIL;
const password = process.env.MYRTE_ADMIN_E2E_PASSWORD;

test('an unknown administration route remains behind the AAL2/role gate', async ({ page }) => {
  await page.goto('/route-administration-inconnue-synthetique');
  await expect(page).toHaveURL(/\/connexion$/);
  await expect(page.getByRole('heading', { name: 'Connexion administration' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Page introuvable' })).toHaveCount(0);
});

test.describe('unknown admin route after password sign-in', () => {
  test.skip(!email || !password, 'Synthetic admin E2E credentials required');

  test('cannot bypass MFA by navigating to an unknown route', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    await page.goto('/route-administration-inconnue-synthetique');
    await expect(page).toHaveURL(/\/mfa$/);
    await expect(page.getByRole('heading', { name: 'Authentification renforcée' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Page introuvable' })).toHaveCount(0);
  });
});
