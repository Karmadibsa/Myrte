import { expect, test } from '@playwright/test';

const password = process.env.MYRTE_E2E_PASSWORD;
const email = 'ptest03@myrte.local';

test.describe('study participant space', () => {
  test.skip(!password, 'MYRTE_E2E_PASSWORD is required');

  test('offers a retry if loading study context temporarily fails', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    let failOnce = true;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/get_my_study_context'),
      async (route) => {
        if (failOnce) {
          failOnce = false;
          await route.abort('failed');
        } else {
          await route.continue();
        }
      },
    );
    await page.goto('/etude');
    await expect(
      page.getByRole('button', { name: 'Réessayer le chargement de l’étude' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Réessayer le chargement de l’étude' }).click();
    await expect(page.getByText('PTEST03', { exact: true })).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Réessayer le chargement de l’étude' }),
    ).toHaveCount(0);
  });

  test('keeps confirmed withdrawal visible if the follow-up refresh fails', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/etude');
    await expect(page.getByText('PTEST03', { exact: true })).toBeVisible();

    // The server-side mutation is mocked: never withdraw a shared fixture.
    let withdrawn = false;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/withdraw_from_study'),
      async (route) => {
        withdrawn = true;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: '[{"withdrawn_at":"2026-10-15T12:00:00+00:00","already_withdrawn":false}]',
        });
      },
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/get_my_study_context'),
      async (route) => {
        if (withdrawn) await route.abort('failed');
        else await route.continue();
      },
    );
    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Me retirer de l’étude' }).click();

    await expect(page.getByRole('status')).toContainText(
      'Votre retrait de l’étude est enregistré.',
    );
    await expect(page.getByText('Retirée', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Me retirer de l’étude' })).toHaveCount(0);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Réessayer le chargement de l’étude' }),
    ).toBeVisible();
  });

  test('shows participant context and requires explicit confirmation before withdrawal', async ({
    page,
  }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    await page.goto('/etude');
    await expect(page.getByRole('heading', { name: 'Étude', exact: true })).toBeVisible();
    await expect(page.getByText('PTEST03', { exact: true })).toBeVisible();
    await expect(page.getByText('En cours', { exact: true })).toBeVisible();
    await expect(
      page.getByText(
        'Vous pouvez quitter l’étude sans supprimer votre compte Myrte. Les étapes de recherche futures ne seront alors plus proposées.',
        { exact: true },
      ),
    ).toBeVisible();

    let dialogMessage = '';
    page.once('dialog', async (dialog) => {
      dialogMessage = dialog.message();
      await dialog.dismiss();
    });

    await page.getByRole('button', { name: 'Me retirer de l’étude' }).click();

    await expect.poll(() => dialogMessage).toContain('Votre compte Myrte ne sera pas supprimé.');
    await expect(page.getByText('En cours', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Me retirer de l’étude' })).toBeVisible();

    // Tant que J0 n'est pas répondu, la porte de l'étude ferme le reste de l'appli.
    await page.goto('/profil');
    await expect(page).toHaveURL(/\/etude\/questionnaire$/);
  });
});
