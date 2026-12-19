import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const activityId = 'e3333333-3333-4333-8333-333333333333';
const unrelatedSession = 'e4444444-4444-4444-8444-444444444444';

test.describe('direct spontaneous RPC confirmation is fail-closed', () => {
  test.skip(!email || !password, 'Synthetic E2E credentials required');

  test('a HTTP 200 carrying only a valid but unrelated session ID keeps the original draft', async ({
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
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/activity_types'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: activityId,
              label: 'Marche synthétique',
              is_system: true,
              owner_user_id: null,
            },
          ]),
        }),
    );

    let requests = 0;
    let originalRequestId: string | null = null;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_spontaneous_session_idempotent'),
      (route) => {
        requests += 1;
        const body = route.request().postDataJSON() as { p_client_request_id: string };
        originalRequestId = body.p_client_request_id;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          // A valid UUID is not evidence for this request or its owner.
          body: JSON.stringify({ id: unrelatedSession }),
        });
      },
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/seances/spontanee');
    await page.getByLabel('Durée réelle (min)').fill('38');
    await page.getByRole('button', { name: 'Enregistrer l’activité' }).click();

    await expect(
      page.getByText(/Le serveur n’a pas confirmé la création de cette activité/),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Vérifier sur le serveur, sans nouvel envoi' }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/seances\/spontanee$/);
    expect(originalRequestId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(requests).toBe(1);
  });
});
