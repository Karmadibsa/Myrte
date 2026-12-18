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
    await card.getByLabel('Où en êtes-vous aujourd’hui ?').fill('8');
    await card.getByRole('button', { name: 'Mettre à jour' }).click();
    await expect(card).toContainText('8 km sur 10 km · départ à 6,5 km');

    await card.getByRole('button', { name: 'Mettre de côté' }).click();
    await page.getByText(/Atteints ou mis de côté/).click();
    page.once('dialog', (dialog) => dialog.accept());
    await card.getByRole('button', { name: 'Supprimer' }).click();
    await expect(page.getByRole('status')).toContainText('est supprimé');
    await expect(card).toHaveCount(0);
  });
});
