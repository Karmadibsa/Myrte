import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('week summary recovery', () => {
  test.skip(!email || !password, 'Synthetic E2E credentials required');

  test('does not confuse network failure and empty week', async ({ page }) => {
    let reads = 0;
    await page.route(url => url.pathname.endsWith('/rpc/get_week_sessions'), route => {
      reads += 1;
      return reads === 1 ? route.abort('failed') : route.fulfill({
        status: 200, contentType: 'application/json', body: '[]',
      });
    });
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await page.goto('/semaine');

    await expect(page.getByText(/Impossible de vérifier les séances de cette semaine/)).toBeVisible();
    await expect(page.getByText('Aucune séance prévue ou réalisée cette semaine.')).toHaveCount(0);
    await page.getByRole('button', { name: 'Réessayer le chargement de la semaine' }).click();
    await expect(page.getByText('Aucune séance prévue ou réalisée cette semaine.')).toBeVisible();
    expect(reads).toBe(2);
  });
});
