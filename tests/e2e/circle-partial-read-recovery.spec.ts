import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('Circle complete privacy-aware loading', () => {
  test.skip(!email || !password, 'Synthetic local credentials required');

  test('never declares the Circle empty from a single failed projection', async ({ page }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({ onboarding_completed_at: '2026-10-16T09:00:00Z' }),
        }),
    );
    const relationshipId = 'd1111111-1111-4111-8111-111111111111';
    let activityReads = 0;
    const rpcNames = [
      'get_circle_relationships',
      'get_social_recent_activity',
      'get_social_planned_sessions',
      'get_support_request_inbox',
      'get_my_sent_support_requests',
      'get_encouragement_inbox',
      'get_active_friend_invites',
      'get_my_blocked_users',
    ];
    for (const name of rpcNames) {
      await page.route(
        (url) => url.pathname.endsWith('/rpc/' + name),
        (route) => {
          if (name === 'get_social_recent_activity') {
            activityReads += 1;
            if (activityReads === 1) return route.abort('failed');
          }
          const result =
            name === 'get_circle_relationships'
              ? [
                  {
                    friendship_id: relationshipId,
                    other_user_id: 'd2222222-2222-4222-8222-222222222222',
                    display_name: 'Ami synthétique',
                    social_handle: 'e2e_friend',
                    relationship_status: 'accepted',
                    request_direction: 'none',
                    is_close_friend: false,
                    can_request_support: false,
                  },
                ]
              : [];
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(result),
          });
        },
      );
    }
    await page.route(
      (url) => url.pathname.includes('/rest/v1/social_reaction_catalog'),
      (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/cercle');

    await expect(
      page.getByText(/Les relations et les activités partagées n’ont pas pu être vérifiées/),
    ).toBeVisible();
    await expect(page.getByText('Vous n’avez encore aucun ami dans Myrte.')).toHaveCount(0);
    await expect(page.getByText('Ami synthétique')).toHaveCount(0);
    await page.getByRole('button', { name: 'Réessayer le chargement' }).click();
    await expect(page.getByRole('link', { name: 'Ami synthétique' })).toBeVisible();
    expect(activityReads).toBe(2);
  });
});
