import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const sessionId = '11111111-1111-4111-8111-111111111111';
const activityId = '22222222-2222-4222-8222-222222222222';

test.describe('confirmed result when follow-up refresh fails', () => {
  test.skip(!email || !password, 'Synthetic E2E account credentials required');

  test('one confirmed RPC does not become a second submission after detail read failure', async ({
    page,
  }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    let serverSaved = false;
    let writes = 0;
    await page.route(
      (url) =>
        url.pathname.endsWith('/rest/v1/sessions') &&
        url.searchParams.get('id') === 'eq.' + sessionId,
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({
            id: sessionId,
            user_id: '00000000-0000-4000-8000-000000000001',
            updated_at: '2026-10-15T10:00:00.000+00:00',
            origin: 'planned',
            result_status: serverSaved ? 'completed_as_planned' : null,
            planned_date: '2026-10-15',
            planned_time: '08:00:00',
            activity_type_id: activityId,
          }),
        }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/record_session_result_idempotent'),
      (route) => {
        writes += 1;
        serverSaved = true;
        // Le serveur confirme la séance, son propriétaire, le statut et l'identifiant
        // de requête d'origine : sans eux l'application refuse de tenir le résultat
        // pour confirmé.
        const sent = route.request().postDataJSON() as { p_client_request_id: string };
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: sessionId,
              user_id: '00000000-0000-4000-8000-000000000001',
              result_status: 'completed_as_planned',
              result_client_request_id: sent.p_client_request_id,
            },
          ]),
        });
      },
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/get_my_session_detail'),
      (route) => route.abort('failed'),
    );

    await page.goto('/seances/' + sessionId);
    await expect(
      page.getByRole('heading', { name: 'Comment s’est passée votre séance ?' }),
    ).toBeVisible();
    await page.getByLabel('Fait, avec mes repères').check();
    await page.getByLabel('Durée réelle (min)').fill('34');
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();

    await expect(
      page.getByRole('button', { name: 'Réessayer le chargement du résultat' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toHaveCount(0);
    expect(writes).toBe(1);
  });
});
