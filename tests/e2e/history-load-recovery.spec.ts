import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('private session history unavailable versus empty', () => {
  test.skip(!email || !password, 'Synthetic local E2E account required');

  test('does not say the user has no sessions after an RPC failure', async ({ page }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({ onboarding_completed_at: '2026-10-16T10:00:00.000Z' }),
        }),
    );

    let calls = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/get_my_session_history'),
      (route) => {
        calls += 1;
        if (calls === 1) return route.abort('failed');
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      },
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/suivi/historique');

    await expect(page.getByRole('heading', { name: 'Historique' })).toBeVisible();
    await expect(page.getByText(/L’historique n’a pas pu être vérifié/)).toBeVisible();
    await expect(page.getByText('Aucune séance enregistrée.')).toHaveCount(0);

    await page.getByRole('button', { name: 'Réessayer le chargement' }).click();
    await expect(page.getByText('Aucune séance enregistrée.')).toBeVisible();
    await expect(page.getByText(/L’historique n’a pas pu être vérifié/)).toHaveCount(0);
    expect(calls).toBe(2);
  });
});
