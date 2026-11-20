import { expect, test, type Page } from '@playwright/test';

const password = process.env.MYRTE_E2E_PASSWORD;
const email = 'ptest05@myrte.local';

async function login(page: Page) {
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe').fill(password!);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).not.toHaveURL(/\/connexion$/);
}

test.describe('spontaneous activity', () => {
  test.skip(!password, 'MYRTE_E2E_PASSWORD is required');

  test('locks a spontaneous activity after offline queueing to prevent conflicting resubmits', async ({
    page,
    context,
  }) => {
    await login(page);
    await page.goto('/seances/spontanee');
    await expect(
      page.getByRole('heading', { name: 'Ajouter une activité spontanée' }),
    ).toBeVisible();
    await expect(page.getByLabel('Durée réelle (min)')).toBeEnabled();

    try {
      await context.setOffline(true);
      await page.getByLabel('Durée réelle (min)').fill('27');
      await page.getByRole('button', { name: 'Enregistrer l’activité' }).click();
      await expect(page.getByRole('status')).toContainText('Activité conservée sur cet appareil.');
      await expect(page.getByLabel('Durée réelle (min)')).toBeDisabled();
      await expect(page.getByLabel('Début de l’activité')).toBeDisabled();
      await expect(
        page.getByRole('button', { name: 'Activité en attente de synchronisation' }),
      ).toBeDisabled();
    } finally {
      await context.setOffline(false);
    }
  });

  test('records a real unplanned activity with Feeling Scale and no fake planned section', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/semaine');

    await page.getByRole('link', { name: 'Ajouter une activité spontanée' }).click();
    await expect(
      page.getByRole('heading', { name: 'Ajouter une activité spontanée' }),
    ).toBeVisible();

    await page.getByLabel('Durée réelle (min)').fill('35');
    await page.getByLabel('Ressenti après la séance (-5 à +5)').fill('4');
    await page.getByRole('button', { name: 'Enregistrer l’activité' }).click();

    await expect(page).toHaveURL(/\/seances\/[0-9a-f-]+$/i);
    await expect(page.getByText('Réalisée spontanément', { exact: false })).toBeVisible();
    await expect(page.getByText('Activité spontanée, non planifiée auparavant.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Repères prévus' })).toHaveCount(0);

    const actual = page.locator('section[aria-labelledby="actual-title"]');
    await expect(actual).toBeVisible();
    await expect(actual).toContainText('35 min');
    await expect(actual).toContainText('Ressenti');
    await expect(actual).toContainText('4');
  });
});
