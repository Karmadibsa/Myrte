import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('weekly review fail-closed loading', () => {
  test.skip(!email || !password, 'Synthetic local E2E account required');

  test('an interrupted list load does not imply zero weekly reviews', async ({ page }) => {
    let attempts = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({ onboarding_completed_at: '2026-10-16T09:00:00.000Z' }),
        }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/weekly_reviews'),
      (route) => {
        attempts += 1;
        if (attempts === 1) return route.abort('failed');
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: '[]',
        });
      },
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/suivi/bilans');

    await expect(page.getByText(/Les bilans enregistrés n’ont pas pu être vérifiés/)).toBeVisible();
    await expect(page.getByText('Aucun bilan enregistré.')).toHaveCount(0);
    await page.getByRole('button', { name: 'Réessayer le chargement des bilans' }).click();
    await expect(page.getByText('Aucun bilan enregistré.')).toBeVisible();
    expect(attempts).toBe(2);
  });
});
