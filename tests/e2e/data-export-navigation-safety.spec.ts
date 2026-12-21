import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('personal export navigation safety', () => {
  test.skip(!email || !password, 'Synthetic local E2E account required');

  test('never downloads a late export after leaving the data settings page', async ({ page }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({ onboarding_completed_at: '2026-10-16T09:00:00Z' }),
        }),
    );
    let exportCalls = 0;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(
      (url) => url.pathname.endsWith('/rpc/export_my_data'),
      async (route) => {
        exportCalls += 1;
        await gate;
        return route
          .fulfill({
            status: 200,
            contentType: 'application/json',
            // This is intentionally NOT a valid complete export. Even without
            // navigating away the client must refuse it.
            body: JSON.stringify({ synthetic: true, owner_user_id: 'not-real' }),
          })
          .catch(() => {});
      },
    );

    let downloads = 0;
    page.on('download', () => {
      downloads += 1;
    });
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/parametres/donnees');
    try {
      await page.getByRole('button', { name: 'Télécharger mon export JSON' }).click();
      await expect.poll(() => exportCalls).toBe(1);
      await page.goto('/accueil');
    } finally {
      release();
    }
    await expect(page.getByRole('heading', { name: 'Aujourd’hui' })).toBeVisible();
    expect(downloads).toBe(0);
    expect(exportCalls).toBe(1);
  });
});
