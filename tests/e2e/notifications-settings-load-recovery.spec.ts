import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('notification settings load and recovery', () => {
  test.skip(!email || !password, 'Synthetic local E2E credentials required');

  test('does not treat failed preference loading as disabled notifications', async ({ page }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({ onboarding_completed_at: '2026-10-16T09:00:00.000Z' }),
        }),
    );

    let reads = 0;
    let updates = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/get_my_notification_preferences'),
      (route) => {
        reads += 1;
        if (reads === 1) return route.abort('failed');
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              category: 'session_reminder',
              // Le serveur simulé confirme la valeur demandée après l'écriture.
              enabled: updates === 0,
              quiet_hours_start: '22:00:00',
              quiet_hours_end: '08:00:00',
            },
          ]),
        });
      },
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/set_notification_preference'),
      (route) => {
        updates += 1;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: 'true',
        });
      },
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/parametres/notifications');

    const reminder = page.getByRole('checkbox', { name: /Séances avec une heure précise/ });
    await expect(page.getByRole('button', { name: 'Réessayer le chargement' })).toBeVisible();
    await expect(reminder).toBeDisabled();
    expect(updates).toBe(0);

    await page.getByRole('button', { name: 'Réessayer le chargement' }).click();
    await expect(reminder).toBeChecked();
    await expect(reminder).toBeEnabled();
    await expect(
      page.getByRole('checkbox', { name: 'Utiliser une plage de silence' }),
    ).toBeChecked();

    // La case change après la réponse du serveur (pas de mise à jour optimiste).
    await reminder.click();
    await expect(page.getByText('Préférence enregistrée.')).toBeVisible();
    await expect(reminder).not.toBeChecked();
    expect(updates).toBe(1);
    expect(reads).toBeGreaterThanOrEqual(3);
  });
});
