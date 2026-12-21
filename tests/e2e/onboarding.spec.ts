import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { localDatabaseReady, settle } from './settle';

const password = process.env.MYRTE_E2E_PASSWORD;
const email = 'ptest08@myrte.local';

test.describe('first onboarding', () => {
  test.skip(!password, 'MYRTE_E2E_PASSWORD is required');

  test('gates a pending user, validates the rhythm, then completes onboarding once', async ({
    page,
  }) => {
    await page.goto('/connexion');

    // A transient profile fetch failure must not bypass onboarding, and
    // retrying must recover without refreshing or revealing server details.
    let failProfile = true;
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      async (route) => {
        if (failProfile) {
          await route.abort('failed');
        } else {
          await route.continue();
        }
      },
    );

    await page.getByLabel('Adresse e-mail').fill(email);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    await expect(page.getByRole('button', { name: 'Réessayer la vérification' })).toBeVisible();
    // Les lectures de profil échouent tant que l'utilisateur n'a pas relancé la
    // vérification : le nombre exact de lectures parallèles n'a pas d'importance.
    failProfile = false;
    await page.getByRole('button', { name: 'Réessayer la vérification' }).click();
    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.getByRole('heading', { name: 'Configurer Myrte' })).toBeVisible();

    await settle(page);
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);

    await page.getByLabel('Nom ou pseudo').fill('Sam E2E');
    await page.getByRole('radio', { name: 'Ma pratique est irrégulière' }).check();
    await page.getByRole('button', { name: 'Continuer' }).click();
    await page
      .getByLabel('Pourquoi souhaitez-vous bouger davantage ?')
      .fill('Trouver une pratique qui reste réaliste même quand la semaine change.');
    await page
      .getByLabel('Votre objectif personnel')
      .fill('Bouger régulièrement sans transformer Myrte en programme imposé.');

    // Resume the first-use form without sending any data to the server.
    await expect(page.getByText('Brouillon enregistré sur cet appareil.')).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Nom ou pseudo')).toHaveValue('Sam E2E');
    await expect(page.getByRole('radio', { name: 'Ma pratique est irrégulière' })).toBeChecked();
    await page.getByRole('button', { name: 'Continuer' }).click();
    await expect(page.getByLabel('Pourquoi souhaitez-vous bouger davantage ?')).toHaveValue(
      'Trouver une pratique qui reste réaliste même quand la semaine change.',
    );
    await expect(page.getByLabel('Votre objectif personnel')).toHaveValue(
      'Bouger régulièrement sans transformer Myrte en programme imposé.',
    );

    await page.getByRole('button', { name: 'Continuer' }).click();
    // Nothing is suggested: both numbers start empty.
    await expect(page.getByLabel('Rythme normal souhaité')).toHaveValue('');
    await page.getByLabel('Minimum réaliste de séances/semaine').fill('3');
    await page.getByLabel('Rythme normal souhaité').fill('2');
    await page.getByRole('button', { name: 'Continuer' }).click();

    await expect(page.getByRole('alert')).toContainText(
      'Le minimum réaliste ne peut pas dépasser le rythme normal.',
    );
    await expect(page).toHaveURL(/\/onboarding$/);

    await page.getByLabel('Minimum réaliste de séances/semaine').fill('1');
    await page.getByRole('button', { name: 'Une séance de plus (normal)' }).click();
    await page.getByRole('button', { name: 'Une séance de moins (normal)' }).click();
    await expect(page.getByLabel('Rythme normal souhaité')).toHaveValue('2');
    await page.getByRole('button', { name: 'Continuer' }).click();

    const activities = page.getByRole('group', { name: 'Activités pratiquées ou envisagées' });
    const firstActivity = activities.getByRole('checkbox').first();
    await expect(firstActivity).toBeVisible();
    await firstActivity.check();
    // The user can leave immediately after explicitly saving, without
    // depending on the autosave debounce to finish.
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(page.getByText('Brouillon enregistré sur cet appareil.')).toBeVisible();
    await page.reload();
    for (let step = 0; step < 3; step += 1)
      await page.getByRole('button', { name: 'Continuer' }).click();
    await expect(
      page
        .getByRole('group', { name: 'Activités pratiquées ou envisagées' })
        .getByRole('checkbox')
        .first(),
    ).toBeChecked();

    await page.getByRole('button', { name: 'Terminer' }).click();

    await expect(page).toHaveURL(/\/accueil$/);
    await expect(page.getByRole('heading', { name: 'Aujourd’hui' })).toBeVisible();

    // First-time use must offer an actual, optional next step rather than
    // redirecting a beginner into a mandatory coaching program.
    const flexiblePlan = page.getByRole('link', {
      name: 'Prévoir une activité sans fixer de date',
    });
    await expect(flexiblePlan).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Noter une activité déjà réalisée' }),
    ).toBeVisible();
    await flexiblePlan.click();
    await expect(page).toHaveURL(/\/semaine\?mode=souple$/);
    await expect(page.getByLabel('Précision')).toHaveValue('week');
    await expect(page.getByLabel('Heure', { exact: true })).toHaveCount(0);
    await expect(page.getByLabel('Date', { exact: true })).toHaveCount(0);
    await page.goto('/accueil');

    // Completion must clear any personal onboarding draft on this device.
    await localDatabaseReady(page);
    const storedOnboardingDrafts = await page.evaluate(
      () =>
        new Promise<number>((resolve, reject) => {
          const open = indexedDB.open('myrte-local');
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const db = open.result;
            const transaction = db.transaction('drafts', 'readonly');
            const all = transaction.objectStore('drafts').getAll();
            all.onerror = () => reject(all.error);
            all.onsuccess = () => {
              const count = all.result.filter(
                (row: { kind: string }) => row.kind === 'onboarding',
              ).length;
              db.close();
              resolve(count);
            };
          };
        }),
    );
    expect(storedOnboardingDrafts).toBe(0);

    await page.goto('/onboarding');
    await expect(page).toHaveURL(/\/accueil$/);

    await page.goto('/profil');
    await expect(page.getByRole('heading', { name: 'Profil et repères' })).toBeVisible();
    await expect(page.getByLabel('Nom ou pseudo')).toHaveValue('Sam E2E');
    await expect(page.getByLabel('Identifiant social')).toHaveValue('');
    await expect(page.getByLabel('Minimum réaliste')).toHaveValue('1');
    await expect(page.getByLabel('Rythme normal')).toHaveValue('2');
  });
});
