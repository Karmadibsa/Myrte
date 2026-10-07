import { expect, test, type Page } from '@playwright/test';

const password = process.env.MYRTE_E2E_PASSWORD;
const email = process.env.MYRTE_E2E_EMAIL;

async function login(page: Page) {
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(email!);
  await page.getByLabel('Mot de passe').fill(password!);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).not.toHaveURL(/\/connexion$/);
}

test.describe('sharing permissions', () => {
  test.skip(!email || !password, 'MYRTE_E2E_EMAIL and MYRTE_E2E_PASSWORD are required');

  test('updates a default sharing permission and restores the initial state', async ({ page }) => {
    await login(page);
    await page.goto('/parametres/confidentialite');
    await expect(page.getByRole('heading', { name: 'Confidentialité et partage' })).toBeVisible();

    const friends = page.getByLabel('Ressenti — Amis');
    const closeFriends = page.getByLabel('Ressenti — Amis proches');
    const initialFriends = await friends.isChecked();

    await friends.click();
    await expect(page.getByRole('status')).toContainText('Réglage enregistré.');
    if (initialFriends) await expect(friends).not.toBeChecked();
    else await expect(friends).toBeChecked();

    if (!initialFriends) {
      await expect(closeFriends).toBeDisabled();
    } else {
      await expect(closeFriends).toBeEnabled();
    }

    await friends.click();
    await expect(page.getByRole('status')).toContainText('Réglage enregistré.');
    if (initialFriends) await expect(friends).toBeChecked();
    else await expect(friends).not.toBeChecked();

    if (initialFriends) {
      await expect(closeFriends).toBeDisabled();
    } else {
      await expect(closeFriends).toBeEnabled();
    }
  });
});
