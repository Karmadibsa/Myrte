import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('trend evidence and feedback', () => {
  test.skip(!email || !password, 'MYRTE_E2E_EMAIL and MYRTE_E2E_PASSWORD are required');

  test.beforeEach(async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
  });

  test('recalculates an explainable trend, opens its evidence and records feedback', async ({
    page,
  }) => {
    await page.goto('/suivi/tendances');
    await expect(page.getByRole('heading', { name: 'Tendances' })).toBeVisible();

    await page.getByRole('button', { name: 'Recalculer les tendances' }).click();

    const trendItem = page
      .locator('li')
      .filter({
        has: page.getByRole('button', {
          name: /Voir les preuves|Masquer les preuves|Chargement des preuves/,
        }),
      })
      .first();

    await expect(trendItem).toBeVisible();

    await trendItem.getByRole('button', { name: 'Voir les preuves' }).click();
    const evidenceRegion = trendItem.getByRole('region', { name: /Preuves du constat/ });
    await expect(evidenceRegion).toBeVisible();
    await expect(evidenceRegion.locator('li').first()).toBeVisible();

    await trendItem.getByRole('button', { name: 'Pertinent', exact: true }).click();
    await expect(trendItem.getByText('Votre avis :', { exact: false })).toContainText('Pertinent');

    await trendItem.getByRole('button', { name: 'Je ne sais pas encore' }).click();
    await expect(trendItem.getByText('Votre avis :', { exact: false })).toContainText(
      'Je ne sais pas encore',
    );
  });
});
