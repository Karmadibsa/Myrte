import { expect, test, type Page } from '@playwright/test';

const password = process.env.MYRTE_E2E_PASSWORD;
const authorEmail = 'ptest04@myrte.local';
const friendEmail = 'ptest05@myrte.local';

async function login(page: Page, email: string) {
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe').fill(password!);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).not.toHaveURL(/\/connexion$/);
}

async function logout(page: Page) {
  await page.goto('/reglages');
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL(/\/connexion$/);
}

test.describe('fil du Cercle', () => {
  test.skip(!password, 'MYRTE_E2E_PASSWORD is required');

  test('a friend comments privately under a post, only the author can read it', async ({
    page,
  }) => {
    const text = `Sortie e2e ${Date.now()}`;

    await login(page, authorEmail);
    await page.goto('/cercle/fil');
    await page.getByLabel('Partager quelque chose').fill(text);
    await page.getByRole('button', { name: 'Publier' }).first().click();
    const post = page.getByRole('article').filter({ hasText: text });
    await expect(post).toBeVisible();
    await logout(page);

    await login(page, friendEmail);
    await page.goto('/cercle/fil');
    const friendView = page.getByRole('article').filter({ hasText: text });
    await expect(friendView).toBeVisible();
    await friendView.getByRole('button', { name: /Commenter|Commentaires/ }).click();
    await friendView.getByLabel('Votre commentaire').fill('Mot privé e2e');
    await friendView.getByLabel(/Visible uniquement par/).check();
    await friendView.getByRole('button', { name: 'Publier' }).click();
    await expect(friendView.getByText('Visible uniquement par l’auteur')).toBeVisible();
    await logout(page);

    await login(page, authorEmail);
    await page.goto('/cercle/fil');
    const ownView = page.getByRole('article').filter({ hasText: text });
    await ownView.getByRole('button', { name: /Commentaires/ }).click();
    await expect(ownView.getByText('Mot privé e2e')).toBeVisible();

    // Nettoyage : suppression en un clic, avec « Annuler » pendant 5 s.
    await ownView.getByRole('button', { name: 'Supprimer' }).first().click();
    await expect(page.getByRole('button', { name: 'Annuler' })).toBeVisible();
  });

  test('outings are searched by city and radius, with no location prompt', async ({ page }) => {
    await login(page, authorEmail);
    await page.goto('/cercle/fil');
    await page.getByRole('radio', { name: 'Sorties' }).click();
    await expect(page.getByText('Aucune position n’est utilisée')).toBeVisible();
    await page.getByLabel('Rayon').selectOption('100');
    await page.getByLabel('Ville').first().fill('luneville');
    await page
      .getByRole('option', { name: /Lunéville/ })
      .first()
      .click();
    await expect(page.getByLabel('Ville').first()).toHaveValue('Lunéville');
    await expect(page.getByLabel('Rayon')).toHaveValue('100');
  });
});
