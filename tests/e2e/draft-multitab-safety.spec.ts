import { expect, test, type Page } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const sessionId = '11111111-1111-4111-8111-111111111111';
const activityId = '22222222-2222-4222-8222-222222222222';

/** « Mon brouillon » est replié : ses boutons n'apparaissent qu'une fois ouvert. */
async function openDraftTools(page: Page) {
  const tools = page.locator('details.ak-draft');
  if (!(await tools.evaluate((node) => (node as HTMLDetailsElement).open)))
    await tools.locator('summary').click();
}

test.describe('cross-tab draft version safety', () => {
  test.skip(!email || !password, 'Only local synthetic accounts are supported');

  test('two editors cannot silently overwrite or delete the newer draft of the same session', async ({
    page,
    context,
  }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    await context.route(
      (url) => url.pathname.endsWith('/rest/v1/activity_types'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([{ id: activityId, label: 'Marche synthétique' }]),
        }),
    );
    await context.route(
      (url) => url.pathname.endsWith('/rest/v1/reason_catalog'),
      (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    );

    await context.route(
      (url) =>
        url.pathname.endsWith('/rest/v1/sessions') &&
        url.searchParams.get('id') === 'eq.' + sessionId,
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({
            id: sessionId,
            user_id: '00000000-0000-4000-8000-000000000001',
            updated_at: '2026-10-15T10:00:00.000+00:00',
            origin: 'planned',
            result_status: null,
            activity_type_id: activityId,
            planning_precision: 'date',
            planned_date: '2026-10-15',
            planned_time: null,
            planned_week_start: null,
            planned_duration_minutes: 40,
            planned_distance_meters: null,
            intention_note: 'Version serveur synthétique',
          }),
        }),
    );

    // Both tabs read the same base revision before either saves.
    const tabB = await context.newPage();
    await Promise.all([
      page.goto('/seances/' + sessionId + '/modifier'),
      tabB.goto('/seances/' + sessionId + '/modifier'),
    ]);
    await expect(page.getByRole('heading', { name: 'Modifier la séance' })).toBeVisible();
    await expect(tabB.getByRole('heading', { name: 'Modifier la séance' })).toBeVisible();

    await page.getByLabel('Note d’intention').fill('VERSION-UN-ONGLET-A');
    await openDraftTools(page);
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(
      page.getByText('Brouillon de modification enregistré sur cet appareil.'),
    ).toBeVisible();

    await tabB.getByLabel('Note d’intention').fill('VERSION-DEUX-ONGLET-B');
    await openDraftTools(tabB);
    // L'onglet B peut déjà avoir détecté la version de l'onglet A (le bouton est
    // alors désactivé) ou ne la détecter qu'à l'enregistrement : les deux sont sûrs.
    const saveB = tabB.getByRole('button', { name: 'Enregistrer le brouillon maintenant' });
    await expect(async () => {
      if (await saveB.isEnabled()) await saveB.click({ timeout: 1000 });
      await expect(tabB.getByText(/changé dans un autre onglet/)).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    await expect(tabB.getByRole('button', { name: 'Enregistrer', exact: true })).toBeDisabled();
    await expect(
      tabB.getByRole('button', { name: 'Effacer le brouillon de modification' }),
    ).toBeDisabled();

    // The user explicitly chooses to load the other tab's saved version.
    tabB.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await tabB.getByRole('button', { name: 'Recharger le brouillon de cet appareil' }).click();
    await expect(tabB.getByLabel('Note d’intention')).toHaveValue('VERSION-UN-ONGLET-A');
    await openDraftTools(tabB);
    await expect(
      tabB.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }),
    ).toBeEnabled();

    // The current owner can remove the synthetic local copy. This test
    // never calls the server mutation or delete RPC.
    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await openDraftTools(page);
    await page.getByRole('button', { name: 'Effacer le brouillon de modification' }).click();
    await expect(page.getByLabel('Note d’intention')).toHaveValue('Version serveur synthétique');
    await tabB.close();
  });

  test('an account change does not keep an old tab as owner of a local draft', async ({
    page,
    context,
  }) => {
    // This scenario deliberately avoids user B credentials; it proves that
    // privacy cleanup invalidates the local records while other tabs exist.
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    const tabB = await context.newPage();
    await tabB.goto('/reglages');
    await page.goto('/reglages');
    await expect(page.getByRole('button', { name: 'Se déconnecter' })).toBeVisible();
    await page.getByRole('button', { name: 'Se déconnecter' }).click();
    await expect(page).toHaveURL(/\/connexion$/);
    await expect(tabB).toHaveURL(/\/connexion$/, { timeout: 15000 });
    await tabB.close();
  });
});
