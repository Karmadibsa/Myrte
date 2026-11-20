import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const relationId = 'd3333333-3333-4333-8333-333333333333';

test.describe('relationship permission failure handling', () => {
  test.skip(!email || !password, 'Synthetic local credentials required');

  test('does not show a private goal with partially unverified permissions', async ({ page }) => {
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
      (url) => url.pathname.endsWith('/rpc/get_circle_relationships'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              friendship_id: relationId,
              other_user_id: 'd4444444-4444-4444-8444-444444444444',
              display_name: 'Relation synthétique',
              social_handle: null,
              relationship_status: 'accepted',
              is_close_friend: false,
            },
          ]),
        }),
    );
    const results: Record<string, unknown> = {
      get_my_person_sharing_overrides: [],
      get_my_person_notification_preferences: [],
      get_social_profile_summary: [{ goal_text: 'SYNTHETIC-PRIVATE-GOAL' }],
      get_effective_sharing_for_person: [{ permission_key: 'completed_activity', allowed: true }],
    };
    let sharingReads = 0;
    for (const [rpc, result] of Object.entries(results)) {
      await page.route(
        (url) => url.pathname.endsWith('/rpc/' + rpc),
        (route) => {
          if (rpc === 'get_effective_sharing_for_person') {
            sharingReads += 1;
            if (sharingReads === 1) return route.abort('failed');
          }
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(result),
          });
        },
      );
    }

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/cercle/' + relationId);

    await expect(page.getByRole('button', { name: 'Réessayer le chargement' })).toBeVisible();
    await expect(page.getByText('SYNTHETIC-PRIVATE-GOAL')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Bloquer' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Réessayer le chargement' }).click();
    await expect(page.getByText('SYNTHETIC-PRIVATE-GOAL')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Relation synthétique' })).toBeVisible();
    expect(sharingReads).toBe(2);
  });
});
