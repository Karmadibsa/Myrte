import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test('unknown web route provides a safe public fallback, not a developer error', async ({
  page,
}) => {
  await page.goto('/route-inconnue-myrte-synthetique');
  await expect(page.getByRole('heading', { name: 'Page introuvable' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Consulter l’aide' })).toHaveAttribute(
    'href',
    '/aide',
  );
  await expect(page.getByRole('link', { name: 'Retourner à l’accueil' })).toHaveAttribute(
    'href',
    '/accueil',
  );
  // Unknown routes should not reveal an internal React Router stacktrace.
  await expect(page.getByText(/Unexpected Application Error|404 Not Found/)).toHaveCount(0);
});

test.describe('unknown web routes while authenticated', () => {
  test.skip(!email || !password, 'Synthetic web E2E credentials required');

  test('keeps main navigation and allows an internal way back', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    await page.goto('/route-inconnue-myrte-synthetique');
    await expect(page.getByRole('heading', { name: 'Page introuvable' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toBeVisible();
    await page.getByRole('link', { name: 'Retourner à l’accueil' }).click();
    await expect(page).toHaveURL(/\/accueil$/);
  });
});
