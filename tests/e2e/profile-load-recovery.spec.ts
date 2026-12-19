import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('private profile loading recovery', () => {
  test.skip(!email || !password, 'Only synthetic local E2E credentials are supported');

  test('never renders partially verified motivations when one profile request fails', async ({
    page,
  }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    let attempts = 0;
    await page.route(
      (url) => url.pathname.includes('/rest/v1/practice_profiles'),
      (route) => {
        attempts += 1;
        if (attempts === 1) return route.abort('failed');
        return route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({
            user_id: '00000000-0000-4000-8000-000000000001',
            current_situation: 'restarting',
            why_text: 'PRIVATE-SYNTHETIC-MOTIVATION',
            goal_text: 'PRIVATE-SYNTHETIC-GOAL',
            realistic_min_sessions_per_week: 1,
            normal_sessions_per_week: 2,
          }),
        });
      },
    );
    await page.route(
      (url) => url.pathname.includes('/rest/v1/profiles'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({
            user_id: '00000000-0000-4000-8000-000000000001',
            display_name: 'Profil synthétique',
            social_handle: null,
            timezone: 'Europe/Paris',
            review_day_of_week: null,
            review_time_local: null,
            onboarding_completed_at: '2026-10-16T09:00:00.000Z',
          }),
        }),
    );
    await page.route(
      (url) => url.pathname.includes('/rest/v1/practice_profile_changes'),
      (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    );

    await page.goto('/profil');
    await expect(
      page.getByRole('button', { name: 'Réessayer le chargement du profil' }),
    ).toBeVisible();
    await expect(page.getByLabel('Pourquoi personnel')).toHaveCount(0);

    await page.getByRole('button', { name: 'Réessayer le chargement du profil' }).click();
    await expect(page.getByLabel('Pourquoi personnel')).toHaveValue('PRIVATE-SYNTHETIC-MOTIVATION');
    await expect(page.getByLabel('Objectif actuel')).toHaveValue('PRIVATE-SYNTHETIC-GOAL');
    expect(attempts).toBe(2);
  });
});
