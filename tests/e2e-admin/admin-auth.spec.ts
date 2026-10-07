import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_ADMIN_E2E_EMAIL;
const password = process.env.MYRTE_ADMIN_E2E_PASSWORD;

test('protected admin redirects unauthenticated users to sign in', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/connexion$/);
  await expect(page.getByRole('heading', { name: 'Connexion administration' })).toBeVisible();
});

test('admin sign-in page has no automatic axe violations', async ({ page }) => {
  await page.goto('/connexion');
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test.describe('admin authentication gate', () => {
  test.skip(
    !email || !password,
    'MYRTE_ADMIN_E2E_EMAIL and MYRTE_ADMIN_E2E_PASSWORD are required',
  );

  test('password authentication never bypasses the AAL2 gate', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();

    await expect(page).not.toHaveURL(/\/connexion$/);
    await expect(
      page.getByRole('heading', { name: 'Authentification renforcée' }),
    ).toBeVisible();

    await expect(page.getByRole('link', { name: 'Participants' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Exports' })).toHaveCount(0);
  });

  test('MFA gate has no automatic axe violations', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page.getByRole('heading', { name: 'Authentification renforcée' })).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});
