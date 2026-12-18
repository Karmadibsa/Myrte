import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('first useful action when the home summary fails', () => {
  test.skip(!email || !password, 'Synthetic local E2E credentials required');

  test('keeps flexible planning and spontaneous recording accessible without inventing progress', async ({
    page,
  }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({ onboarding_completed_at: '2026-10-16T08:00:00.000Z' }),
        }),
    );

    let failedCalls = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/get_home_summary'),
      (route) => {
        failedCalls += 1;
        return route.abort('failed');
      },
    );
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/accueil');

    await expect(page.getByRole('heading', { name: 'Accueil' })).toBeVisible();
    await expect(page.getByText(/Le résumé n’est pas disponible/)).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Noter une activité déjà réalisée' }),
    ).toHaveAttribute('href', '/seances/spontanee');
    await expect(
      page.getByRole('link', { name: 'Prévoir une activité sans fixer de date' }),
    ).toHaveAttribute('href', '/semaine?mode=souple');

    // Unknown server state must not be rendered as successful completion.
    await expect(page.getByText('Rien de particulier à renseigner pour le moment.')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Prévu prochainement' })).toHaveCount(0);
    expect(failedCalls).toBeGreaterThan(0);

    await page.getByRole('link', { name: 'Prévoir une activité sans fixer de date' }).click();
    await expect(page).toHaveURL(/\/semaine\?mode=souple$/);
  });
});
