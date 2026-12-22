import { expect, test } from '@playwright/test';

const password = process.env.MYRTE_E2E_PASSWORD;
const invite = 'a'.repeat(64);

test.describe('Circle invite deep links and first login', () => {
  test.skip(!password, 'Local synthetic E2E credentials required');

  test('a signed-out invite recipient keeps the token through login without auto-accepting', async ({
    page,
  }) => {
    let accepts = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/accept_friend_invite'),
      async (route) => {
        accepts += 1;
        await route.abort('failed');
      },
    );

    await page.goto('/cercle#invite=' + invite);
    await expect(page).toHaveURL(/\/connexion$/);
    await expect(page.getByRole('link', { name: 'Créer un compte' })).toBeVisible();

    await page.getByLabel('Adresse e-mail').fill('ptest04@myrte.local');
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();

    await expect(page).toHaveURL(/\/cercle$/);
    await expect(page.getByRole('heading', { name: 'Cercle' })).toBeVisible();
    await expect(page.getByLabel('Code d’invitation')).toHaveValue(invite);
    expect(page.url()).not.toContain(invite);
    expect(accepts).toBe(0);
    await expect(page.getByRole('button', { name: 'Accepter l’invitation' })).toBeVisible();
  });

  test('a personal QR code fills the exact handle and sends nothing by itself', async ({
    page,
  }) => {
    let requests = 0;
    page.on('request', (request) => {
      if (request.url().endsWith('/rpc/request_friendship_by_handle')) requests += 1;
    });
    await page.goto('/cercle#ami=ptest02');
    await expect(page).toHaveURL(/\/connexion$/);
    await page.getByLabel('Adresse e-mail').fill('ptest04@myrte.local');
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).toHaveURL(/\/cercle$/);
    await expect(page.getByLabel('Identifiant exact')).toHaveValue('ptest02');
    expect(requests).toBe(0);

    await page.getByRole('button', { name: 'Afficher mon code' }).click();
    await expect(page.getByRole('img', { name: /^Code QR de @/ })).toBeVisible();
  });

  test('a person who still needs onboarding returns to the invite after setup', async ({
    page,
  }) => {
    let needsOnboarding = true;
    let completions = 0;
    let accepts = 0;

    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      async (route) => {
        if (!needsOnboarding) return route.continue();
        return route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({ onboarding_completed_at: null }),
        });
      },
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/complete_onboarding'),
      async (route) => {
        completions += 1;
        needsOnboarding = false;
        return route.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
      },
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/accept_friend_invite'),
      async (route) => {
        accepts += 1;
        await route.abort('failed');
      },
    );

    await page.goto('/cercle#invite=' + invite);
    await expect(page).toHaveURL(/\/connexion$/);
    await page.getByLabel('Adresse e-mail').fill('ptest04@myrte.local');
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();

    await expect(page).toHaveURL(/\/onboarding$/);
    await page.getByLabel('Nom ou pseudo').fill('Test invitation');
    await page.getByRole('radio', { name: 'Ma pratique est irrégulière' }).check();
    await page.getByRole('button', { name: 'Continuer' }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();
    await page.getByLabel('Minimum réaliste de séances/semaine').fill('1');
    await page.getByLabel('Rythme normal souhaité').fill('2');
    await page.getByRole('button', { name: 'Continuer' }).click();
    await page.getByRole('button', { name: 'Terminer' }).click();

    await expect(page).toHaveURL(/\/cercle$/);
    await expect(page.getByLabel('Code d’invitation')).toHaveValue(invite);
    expect(page.url()).not.toContain(invite);
    expect(completions).toBe(1);
    expect(accepts).toBe(0);
  });

  test('registration link carries invite intent in page state without adding a query parameter', async ({
    page,
  }) => {
    await page.goto('/cercle#invite=' + invite);
    await expect(page).toHaveURL(/\/connexion$/);
    await page.getByRole('link', { name: 'Créer un compte' }).click();
    await expect(page).toHaveURL(/\/bienvenue$/);
    await page.getByRole('button', { name: 'Suivant' }).click();
    await page.getByRole('button', { name: 'Suivant' }).click();
    await page.getByRole('button', { name: 'Créer mon compte' }).click();
    await expect(page).toHaveURL(/\/inscription$/);
    await expect(
      page.getByText('ouvrez de nouveau le lien d’invitation reçu', { exact: false }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Déjà inscrit ? Se connecter' }).click();
    await expect(page).toHaveURL(/\/connexion$/);
  });
});
