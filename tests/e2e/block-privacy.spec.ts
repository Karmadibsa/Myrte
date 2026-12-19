import { expect, test, type Page } from '@playwright/test';
<<<<<<< HEAD
import { openAddFriend } from './circle-helpers';
=======
import { openAddFriend, openBlocked } from './circle-helpers';
>>>>>>> origin/dev

const password = process.env.MYRTE_E2E_PASSWORD;

async function login(page: Page, email: string) {
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe').fill(password!);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).not.toHaveURL(/\/connexion$/);
}

async function logout(page: Page) {
  await page.goto('/profil');
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL(/\/connexion$/);
}

test.describe('Circle block privacy', () => {
  test.skip(!password, 'MYRTE_E2E_PASSWORD is required');

  test('does not reveal an incoming block and lets the blocker undo their own block', async ({
    page,
  }) => {
    await login(page, 'ptest07@myrte.local');
    await page.goto('/parametres/confidentialite');

    await openBlocked(page);
    const blockedForPeer = page.locator('section[aria-labelledby="blocked-title"]');
    await expect(blockedForPeer).toBeVisible();
    await expect(blockedForPeer).toContainText('Vous n’avez bloqué personne.');
    await expect(blockedForPeer).not.toContainText('Malo Test');

<<<<<<< HEAD
    await page.goto('/cercle');
=======
>>>>>>> origin/dev
    await openAddFriend(page);
    await page.getByLabel('Identifiant exact').fill('ptest06');
    await page.getByRole('button', { name: 'Envoyer une demande' }).click();
    await expect(page.getByRole('alert')).toContainText(
      'Cette demande n’est pas disponible pour cet identifiant.',
    );
    await expect(page.getByRole('alert')).not.toContainText('relationship_blocked');

    await logout(page);

    await login(page, 'ptest06@myrte.local');
    await page.goto('/parametres/confidentialite');

    await openBlocked(page);
    const blockedForOwner = page.locator('section[aria-labelledby="blocked-title"]');
    await expect(blockedForOwner).toContainText('Zoé Test');
    await blockedForOwner.getByRole('button', { name: 'Débloquer' }).click();

    await expect(page.getByRole('status')).toContainText('Personne débloquée.');
    await expect(blockedForOwner).toContainText('Vous n’avez bloqué personne.');
    await expect(blockedForOwner).not.toContainText('Zoé Test');

    await page.reload();
    await expect(page.locator('section[aria-labelledby="blocked-title"]')).toContainText(
      'Vous n’avez bloqué personne.',
    );
  });
});
