import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_ADMIN_E2E_EMAIL;
const password = process.env.MYRTE_ADMIN_E2E_PASSWORD;

test.describe('admin MFA error recovery', () => {
  test.skip(!email || !password, 'Synthetic admin AAL1 E2E credentials required');

  test('retry executes a new MFA factor lookup rather than remaining on loading', async ({
    page,
  }) => {
    let factorLookups = 0;
    await page.route(
      (url) => url.pathname.endsWith('/auth/v1/factors'),
      (route) => {
        factorLookups += 1;
        return route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Synthetic temporary MFA service failure' }),
        });
      },
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).toHaveURL(/\/mfa$/);

    const retry = page.getByRole('button', { name: 'Réessayer' });
    await expect(retry).toBeVisible();
    expect(factorLookups).toBe(1);

    await retry.click();

    // A regression of the old startedForUser guard would leave the page
    // indefinitely in "Préparation du deuxième facteur…" after this click.
    await expect(retry).toBeVisible();
    expect(factorLookups).toBe(2);
    await expect(page.getByRole('link', { name: 'Participants' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Exports' })).toHaveCount(0);
  });
});
