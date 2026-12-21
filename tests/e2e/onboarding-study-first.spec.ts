import { expect, test } from '@playwright/test';

const password = process.env.MYRTE_E2E_PASSWORD;
const email = 'ptest08@myrte.local';

// Parcours d'arrivée dans l'ordre de la maquette : l'étude est proposée avant le profil.
// L'offre est simulée (inscriptions ouvertes) : le test ne modifie rien côté serveur.
test.describe('étude proposée avant le profil', () => {
  test.skip(!password, 'MYRTE_E2E_PASSWORD is required');

  test('un refus mène au profil, sans rien collecter, et l’offre n’est pas reposée', async ({
    page,
  }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rpc/get_my_study_overview'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            enrollment: 'open',
            notice_version: 'notice-v2',
            participating: false,
            withdrawn: false,
            due: null,
            completed: [],
            targets: null,
          }),
        }),
    );
    let joinCalls = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/join_study'),
      (route) => {
        joinCalls += 1;
        return route.abort('failed');
      },
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();

    await expect(page).toHaveURL(/\/bienvenue\/etude$/);
    await expect(page.getByRole('heading', { name: 'Avant de commencer' })).toBeVisible();
    await expect(page.getByText('Étape 1 sur 2')).toBeVisible();

    // La notice se lit écran par écran, sans défiler ; refuser reste possible partout.
    await page.setViewportSize({ width: 390, height: 844 });
    const decline = page.getByRole('button', { name: 'Continuer sans participer à l’étude' });
    for (const title of ['Participer à l’étude', 'Ce qui est utilisé', 'Votre accord']) {
      await page.getByRole('button', { name: 'Lire la suite' }).click();
      await expect(page.getByRole('heading', { name: title, exact: true })).toBeFocused();
      await expect(decline).toBeInViewport({ ratio: 1 });
    }
    const boxes = page.getByRole('checkbox');
    await expect(boxes).toHaveCount(2);
    await expect(boxes.nth(0)).not.toBeChecked();
    await expect(boxes.nth(1)).not.toBeChecked();
    await page.getByRole('button', { name: 'Participer à l’étude', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('les deux cases');

    await page.getByRole('button', { name: 'Continuer sans participer à l’étude' }).click();
    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.getByRole('heading', { name: 'Configurer Myrte' })).toBeVisible();
    await expect(page.getByText('Étape 2 sur 2')).toBeVisible();
    expect(joinCalls).toBe(0);

    // Un rechargement ne repropose pas l'étude à quelqu'un qui vient de la refuser.
    await page.reload();
    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.getByRole('heading', { name: 'Configurer Myrte' })).toBeVisible();
  });
});
