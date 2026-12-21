import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

const original = {
  id: 'c3333333-3333-4333-8333-333333333333',
  label: 'Marche synthétique',
  is_system: true,
  supports_duration: true,
  supports_distance: false,
  owner_user_id: null,
};
const custom = {
  ...original,
  id: 'c4444444-4444-4444-8444-444444444444',
  label: 'Activité personnalisée synthétique',
  is_system: false,
  owner_user_id: '00000000-0000-4000-8000-000000000001',
};

test.describe('private activity catalog recovery', () => {
  test.skip(!email || !password, 'Only synthetic E2E credentials supported');

  test('distinguishes a failed preference read and a partially confirmed create', async ({
    page,
  }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({ onboarding_completed_at: '2026-10-16T09:00:00.000Z' }),
        }),
    );

    let preferenceReads = 0;
    let createCalls = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/activity_types'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(createCalls ? [original, custom] : [original]),
        }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/user_activity_preferences'),
      (route) => {
        preferenceReads += 1;
        if (preferenceReads === 1) return route.abort('failed');
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      },
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_custom_activity'),
      (route) => {
        createCalls += 1;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ id: custom.id }),
        });
      },
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/set_activity_preference'),
      (route) =>
        route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ code: 'synthetic_preference_failure', message: 'Synthetic only' }),
        }),
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/parametres/activites');

    await expect(page.getByText(/La liste des activités n’a pas pu être vérifiée/)).toBeVisible();
    await expect(page.getByText('Marche synthétique')).toHaveCount(0);
    await page.getByRole('button', { name: 'Réessayer le chargement' }).click();
    await expect(page.getByText('Marche synthétique')).toBeVisible();

    await page.getByText('Ajouter une activité', { exact: true }).click();
    await page
      .getByRole('textbox', { name: 'Nom', exact: true })
      .fill('Activité personnalisée synthétique');
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();

    await expect(page.getByText(/Vérifiez la liste avant de réessayer/)).toBeVisible();
    await expect(
      page.getByText('Activité personnalisée synthétique', { exact: true }),
    ).toBeVisible();
    await expect(page.getByText('Activité personnalisée ajoutée.')).toHaveCount(0);
    expect(createCalls).toBe(1);
  });
});
