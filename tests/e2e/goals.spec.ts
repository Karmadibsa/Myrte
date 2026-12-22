import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const password = process.env.MYRTE_E2E_PASSWORD;
const email = 'ptest02@myrte.local';

test.describe('personal goals', () => {
  test.skip(!password, 'MYRTE_E2E_PASSWORD is required');

  test('creates, updates, sets aside and deletes a goal', async ({ page }) => {
    const title = `Courir ${Date.now()} m`;
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    await page.getByRole('link', { name: 'Objectifs', exact: true }).click();
    await page.getByRole('radio', { name: /Cap sportif/ }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();
    await expect(page.getByRole('alert')).toContainText('Décrivez votre objectif');

    await page.getByLabel('Ou écrivez le vôtre').fill(title);
    await page.getByRole('button', { name: 'Continuer' }).click();
    await page.getByLabel('Aujourd’hui', { exact: true }).fill('6,5');
    await page.getByLabel('Visé', { exact: true }).fill('10');
    await page.getByLabel('Unité', { exact: true }).fill('km');
    await page.getByRole('button', { name: 'Ajouter cet objectif' }).click();

    const card = page.getByRole('listitem').filter({ hasText: title });
    await expect(card).toContainText('6,5 km sur 10 km');
    await card.getByRole('button', { name: 'Noter', exact: true }).click();
    await card.getByLabel('Où en êtes-vous aujourd’hui ?').fill('8');
    await card.getByRole('button', { name: 'Mettre à jour' }).click();
    await expect(card).toContainText('8 km sur 10 km · départ à 6,5 km');

    // L'intitulé est figé, le but et la visibilité restent libres.
    await card.getByRole('button', { name: 'Noter', exact: true }).click();
    await card.getByRole('button', { name: 'Modifier' }).click();
    await expect(page.getByLabel('Objectif', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Privé' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.getByLabel('Visé (km)').fill('12');
    await page.getByRole('button', { name: 'Amis proches' }).click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect(card).toContainText('8 km sur 12 km');
    await expect(card).toContainText('Visible : amis proches');

    await card.getByRole('button', { name: 'Noter', exact: true }).click();
    await card.getByRole('button', { name: 'Mettre de côté' }).click();
    await page.getByText(/Atteints ou mis de côté/).click();
    // Supprimer se rattrape pendant 5 secondes, sans fenêtre de confirmation.
    await card.getByRole('button', { name: 'Supprimer' }).click();
    await expect(card).toHaveCount(0);
    await page.getByRole('button', { name: 'Annuler' }).click();
    await page.getByText(/Atteints ou mis de côté/).click();
    await expect(card).toBeVisible();
    const deleted = page.waitForResponse((response) => response.url().includes('delete_my_goal'));
    await card.getByRole('button', { name: 'Supprimer' }).click();
    // Le délai est en pause tant que le pointeur survole le message : on l'écarte.
    await page.mouse.move(0, 0);
    expect((await deleted).ok()).toBe(true);
    await expect(card).toHaveCount(0);
  });
});
