import { expect, test } from '@playwright/test';

// Réponses du serveur d'authentification simulées : aucun e-mail n'est envoyé.
test.describe('confirmation de l’adresse e-mail', () => {
  test('explique une adresse non confirmée et permet un seul renvoi par minute', async ({
    page,
  }) => {
    let resends = 0;
    await page.route(
      (url) => url.pathname.endsWith('/auth/v1/token'),
      (route) =>
        route.fulfill({
          status: 400,
          json: { code: 'email_not_confirmed', error_code: 'email_not_confirmed', msg: 'x' },
        }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/auth/v1/resend'),
      (route) => {
        resends += 1;
        return route.fulfill({ status: 200, json: {} });
      },
    );
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill('nouvelle@myrte.local');
    await page.getByLabel('Mot de passe').fill('mot-de-passe-synthetique');
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page.getByText(/n’est pas encore confirmée/)).toBeVisible();

    await page.getByRole('button', { name: 'Renvoyer l’e-mail' }).click();
    await expect(page.getByText(/un nouvel e-mail vient de partir/)).toBeVisible();
    await expect(page.getByRole('button', { name: /Renvoyer l’e-mail \(\d+ s\)/ })).toBeDisabled();
    expect(resends).toBe(1);
  });

  test('explique un lien expiré', async ({ page }) => {
    await page.goto('/connexion#error=access_denied&error_code=otp_expired');
    await expect(page.getByText(/a expiré ou a déjà servi/)).toBeVisible();
    await page.getByRole('button', { name: 'Renvoyer l’e-mail' }).click();
    await expect(page.getByText('Saisissez d’abord votre adresse e-mail.')).toBeVisible();
  });

  test('propose le renvoi après l’inscription, une fois la minute passée', async ({ page }) => {
    await page.route(
      (url) => url.pathname.endsWith('/auth/v1/signup'),
      (route) =>
        route.fulfill({
          status: 200,
          json: {
            id: '00000000-0000-4000-8000-0000000000aa',
            aud: 'authenticated',
            role: 'authenticated',
            email: 'nouvelle@myrte.local',
            created_at: '2026-12-21T10:00:00Z',
            app_metadata: {},
            user_metadata: {},
            identities: [],
          },
        }),
    );
    await page.goto('/inscription');
    await page.getByLabel('Adresse e-mail').fill('nouvelle@myrte.local');
    await page.getByLabel('Mot de passe').fill('mot-de-passe-synthetique');
    await page.getByRole('button', { name: 'Créer mon compte' }).click();
    await expect(page.getByRole('heading', { name: 'Vérifiez votre boîte mail' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Renvoyer l’e-mail/ })).toBeDisabled();
  });
});
