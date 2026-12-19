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

    const friends = page.getByLabel('Ressenti — Amis', { exact: true });
    const closeFriends = page.getByLabel('Ressenti — Amis proches', { exact: true });

    await expect(friends).toBeVisible();
    // La case est affichée avant la fin du chargement des réglages : on attend
    // qu'elle soit active pour lire l'état initial réel.
    await expect(friends).toBeEnabled();
    const initialFriends = await friends.isChecked();

    try {
      await friends.click();
      await expect(page.getByRole('status')).toContainText('Réglage enregistré.');

      if (initialFriends) {
        await expect(friends).not.toBeChecked();
        await expect(closeFriends).toBeEnabled();
      } else {
        await expect(friends).toBeChecked();
        await expect(closeFriends).toBeChecked();
        await expect(closeFriends).toBeEnabled();
      }
    } finally {
      // Restore the original setting even if an assertion failed after mutation.
      // UI persistence is checked again after refresh below.
      if (!page.isClosed()) {
        try {
          await page.goto('/parametres/confidentialite');
          await expect(friends).toBeVisible();
          await expect(friends).toBeEnabled();
          if ((await friends.isChecked()) !== initialFriends) {
            await friends.click();
            await expect.poll(() => friends.isChecked()).toBe(initialFriends);
          }
        } catch {
          // Best-effort UI recovery. An interrupted run may still require a
          // local database reset before replaying the full suite.
        }
      }
    }

    await page.reload();
    await expect(friends).toBeVisible();
    await expect(friends).toBeEnabled();
    if (initialFriends) {
      await expect(friends).toBeChecked();
      await expect(closeFriends).toBeEnabled();
    } else {
      await expect(friends).not.toBeChecked();
      await expect(closeFriends).toBeEnabled();
    }
  });
});
