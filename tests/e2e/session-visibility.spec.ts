import { expect, test } from '@playwright/test';

const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('qui voit une séance', () => {
  test.skip(!password, 'MYRTE_E2E_PASSWORD is required');

  test('le choix se garde, puis la séance revient au réglage habituel', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill('ptest04@myrte.local');
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).toHaveURL(/\/accueil$/);

    await page.goto('/seances/spontanee');
    await page.getByLabel('Début de l’activité').waitFor();
    await page.getByLabel('Durée réelle (min)').fill('20');
    await page.getByRole('button', { name: 'Enregistrer l’activité' }).click();
    await page.goto('/suivi/historique');
    await page.locator('a[href^="/seances/"]:not([href$="spontanee"])').first().click();

    const audience = page.getByRole('group', { name: 'Qui voit cette séance ?' });
    const back = page.getByRole('button', { name: 'Revenir à mon réglage habituel' });
    await expect(audience.getByRole('button', { pressed: true })).toHaveCount(1);
    const usual = await audience.getByRole('button', { pressed: true }).innerText();
    const other = usual === 'Amis proches' ? 'Privé' : 'Amis proches';
    await audience.getByRole('button', { name: other }).click();
    await expect(back).toBeVisible();

    await page.reload();
    await expect(audience.getByRole('button', { name: other, pressed: true })).toBeVisible();
    await back.click();
    await expect(audience.getByRole('button', { name: usual, pressed: true })).toBeVisible();
    await expect(back).toHaveCount(0);
  });
});
