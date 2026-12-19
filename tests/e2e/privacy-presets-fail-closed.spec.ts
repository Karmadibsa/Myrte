import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('sharing permissions and read failures', () => {
  test.skip(!email || !password, 'Synthetic local E2E account required');

  test('allows close friends to be restricted independently and blocks edits before loading', async ({
    page,
  }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({ onboarding_completed_at: '2026-10-16T09:00:00Z' }),
        }),
    );
    let readCount = 0;
    let writeCount = 0;
    let newCloseValue = false;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/get_my_sharing_presets'),
      (route) => {
        readCount += 1;
        if (readCount === 1) return route.abort('failed');
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            { audience: 'friend', permission_key: 'completed_activity', allowed: true },
            {
              audience: 'close_friend',
              permission_key: 'completed_activity',
              allowed: newCloseValue,
            },
          ]),
        });
      },
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/set_sharing_preset'),
      async (route) => {
        writeCount += 1;
        const body = route.request().postDataJSON() as {
          p_audience: string;
          p_permission_key: string;
          p_allowed: boolean;
        };
        expect(body.p_audience).toBe('close_friend');
        expect(body.p_permission_key).toBe('completed_activity');
        newCloseValue = body.p_allowed;
        await route.fulfill({ status: 200, contentType: 'application/json', body: 'true' });
      },
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/parametres/confidentialite');

    const friend = page.getByRole('checkbox', { name: 'Activité réalisée — Amis', exact: true });
    const closeFriend = page.getByRole('checkbox', {
      name: 'Activité réalisée — Amis proches',
      exact: true,
    });
    await expect(page.getByText(/Les permissions n’ont pas pu être vérifiées/)).toBeVisible();
    await expect(friend).toBeDisabled();
    await expect(closeFriend).toBeDisabled();
    expect(writeCount).toBe(0);

    await page.getByRole('button', { name: 'Réessayer le chargement' }).click();
    await expect(friend).toBeChecked();
    await expect(closeFriend).not.toBeChecked();
    await expect(closeFriend).toBeEnabled();
    // L'interface met la case à jour après la réponse du serveur : click, puis attente.
    await closeFriend.click();
    await expect(closeFriend).toBeChecked();
    expect(writeCount).toBe(1);
    expect(readCount).toBeGreaterThanOrEqual(3);
  });
});
