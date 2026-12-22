import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('défis et sorties du Cercle', () => {
  test.skip(!email || !password, 'E2E credentials are required');

  test.beforeEach(async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe', { exact: true }).fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).toHaveURL(/\/accueil$/);
    await page.goto('/cercle/fil');
  });

  test('un bingo rouvert montre les cases vraiment cochées', async ({ page }) => {
    const title = `E2E bingo ${Date.now()}`;
    await page.getByRole('radio', { name: 'Défis' }).click();
    await page.getByRole('button', { name: 'Lancer un défi' }).click();
    await expect(page.getByRole('heading', { name: 'Lancer un défi' })).toBeFocused();
    await page.getByRole('combobox', { name: /^Format/ }).selectOption('bingo');
    await page.getByLabel('Titre').fill(title);
    await page.getByRole('button', { name: 'Lancer le défi' }).click();

    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    const cells = page.getByRole('group', { name: 'Mes cases' });
    await expect(cells.getByRole('button', { pressed: true })).toHaveCount(0);
    await cells.getByRole('button', { name: 'Sortie sociale' }).click();
    await expect(page.getByText('20 %', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Défis', exact: true }).click();
    // La liste n'affiche que les cinq premiers défis.
    const more = page.getByRole('button', { name: /^Voir (l’autre défi|les \d+ autres défis)$/ });
    const row = page.getByRole('button', { name: new RegExp(title) });
    await expect(row.or(more).first()).toBeVisible();
    if (!(await row.isVisible())) await more.click();
    await row.click();
    const pressed = page
      .getByRole('group', { name: 'Mes cases' })
      .getByRole('button', { pressed: true });
    await expect(pressed).toHaveCount(1);
    await expect(pressed).toHaveText('Sortie sociale');
  });

  test('le créateur choisit son équipe, sans choix d’avance', async ({ page }) => {
    await page.getByRole('radio', { name: 'Défis' }).click();
    await page.getByRole('button', { name: 'Lancer un défi' }).click();
    await page.getByRole('combobox', { name: /^Format/ }).selectOption('team_vs_team');
    const title = `E2E équipes ${Date.now()}`;
    await page.getByLabel('Titre').fill(title);
    await expect(page.getByText(/Les séances faites depuis lundi comptent/)).toBeVisible();
    await page.getByLabel('Mon contrat (km)').fill('20');
    await page.getByRole('button', { name: 'Lancer le défi' }).click();

    const teams = page.getByRole('group', { name: 'Quelle est votre équipe ?' });
    await expect(teams).toBeVisible();
    await expect(page.getByText(/en moyenne/)).toHaveCount(0);
    await teams.getByRole('button', { name: 'Équipe 2' }).click();
    await expect(teams).toHaveCount(0);
    await expect(page.getByText('Équipe 2 : 0 % en moyenne')).toBeVisible();

    // Arrêter le défi : un geste, avec retour en arrière possible, rien d'envoyé avant.
    const stops: string[] = [];
    page.on('request', (request) => {
      if (request.url().endsWith('/rpc/cancel_challenge')) stops.push(request.url());
    });
    await page.getByRole('button', { name: 'Arrêter le défi pour tout le monde' }).click();
    await page.getByRole('button', { name: 'Annuler' }).click();
    expect(stops).toHaveLength(0);
    const more = page.getByRole('button', { name: /^Voir (l’autre défi|les \d+ autres défis)$/ });
    const row = page.getByRole('button', { name: new RegExp(title) });
    await expect(row.or(more).first()).toBeVisible();
    if (!(await row.isVisible())) await more.click();
    await row.click();
    await page.getByRole('button', { name: 'Arrêter le défi pour tout le monde' }).click();
    await expect.poll(() => stops.length, { timeout: 10_000 }).toBe(1);
  });

  test('proposer une sortie prend tout l’écran puis revient à la liste', async ({ page }) => {
    const title = `E2E sortie ${Date.now()}`;
    await page.getByRole('radio', { name: 'Sorties' }).click();
    await page.getByRole('button', { name: 'Proposer une sortie' }).click();
    await expect(page.getByRole('radio', { name: 'Sorties' })).toBeHidden();
    const submit = page.getByRole('button', { name: 'Proposer la sortie' });
    await expect(submit).toBeDisabled();
    await page.getByLabel('Titre').fill(title);
    await expect(page.getByLabel(/^Ouverte à tous les membres/)).not.toBeChecked();
    await submit.click();
    await expect(page.getByRole('radio', { name: 'Sorties' })).toBeVisible();
    const more = page.getByRole('button', {
      name: /^Voir (l’autre sortie|les \d+ autres sorties)$/,
    });
    const row = page.getByText(title, { exact: true });
    await expect(row.or(more).first()).toBeVisible();
    if (!(await row.isVisible())) await more.click();
    await expect(row).toBeVisible();

    const cancelled = page.waitForResponse((r) => r.url().endsWith('/rpc/cancel_outing'));
    await page.getByRole('button', { name: `Annuler la sortie : ${title}` }).click();
    // Le message « Annuler » se met en pause sous le pointeur.
    await page.mouse.move(0, 0);
    await expect(row).toHaveCount(0);
    expect((await cancelled).ok()).toBe(true);
    await expect(row).toHaveCount(0);
  });
});
