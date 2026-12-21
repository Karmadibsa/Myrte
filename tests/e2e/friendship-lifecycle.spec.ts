import { expect, test, type Page } from '@playwright/test';
import { openAddFriend } from './circle-helpers';

const password = process.env.MYRTE_E2E_PASSWORD;
const ptest01Email = process.env.MYRTE_E2E_EMAIL;
const ptest02Email = 'ptest02@myrte.local';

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

test.describe('friendship lifecycle', () => {
  test.skip(!ptest01Email || !password, 'MYRTE_E2E_EMAIL and MYRTE_E2E_PASSWORD are required');

  test('creates, accepts, opens and removes a friendship', async ({ page }) => {
    await login(page, ptest02Email);
    await page.goto('/cercle');

    await openAddFriend(page);
    await page.getByLabel('Identifiant exact').fill('ptest01');
    await page.getByRole('button', { name: 'Envoyer une demande' }).click();

    await expect(page.getByRole('status')).toContainText('Demande envoyée.');
    const outgoing = page.locator('section[aria-labelledby="outgoing-title"]');
    await expect(outgoing).toContainText('Camille Test');
    await expect(outgoing).toContainText('en attente');

    await logout(page);

    await login(page, ptest01Email!);
    await page.goto('/cercle');

    const incoming = page.locator('section[aria-labelledby="incoming-title"]');
    await expect(incoming).toContainText('Hugo Test');
    await incoming.getByRole('button', { name: 'Accepter' }).click();

    await expect(page.getByRole('status')).toContainText('Demande acceptée.');

    const friends = page.locator('section[aria-labelledby="friends-title"]');
    const relationLink = friends.getByRole('link', { name: 'Hugo Test' });
    await expect(relationLink).toBeVisible();
    await relationLink.click();

    await expect(page.getByRole('heading', { name: 'Hugo Test' })).toBeVisible();
    await expect(page.getByText('@ptest02', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Retirer de mes amis' }).click();
    await expect(page).toHaveURL(/\/cercle$/);

    const refreshedFriends = page.locator('section[aria-labelledby="friends-title"]');
    await expect(refreshedFriends).not.toContainText('Hugo Test');
    // Le retrait n'est envoyé qu'après le délai d'annulation de 5 s.
    await expect(page.getByText('retiré de vos amis')).toBeVisible();
    await page.waitForTimeout(6000);

    await openAddFriend(page);
    const inviteSection = page.locator('section[aria-labelledby="private-invite-title"]');
    await inviteSection.getByRole('button', { name: 'Créer une invitation privée' }).click();
    await expect(page.getByRole('status')).toContainText('Invitation privée créée.');

    const inviteToken = (await inviteSection.locator('code').first().textContent())?.trim() ?? '';
    expect(inviteToken.length).toBeGreaterThanOrEqual(32);

    await logout(page);

    await login(page, ptest02Email);
    await page.goto('/cercle');
    await openAddFriend(page);
    await page.getByLabel('Code d’invitation').fill(inviteToken);
    await page.getByRole('button', { name: 'Accepter l’invitation' }).click();

    await expect(page.getByRole('status')).toContainText(
      'Invitation acceptée. Vous êtes maintenant amis.',
    );

    const friendsAfterInvite = page.locator('section[aria-labelledby="friends-title"]');
    const invitedRelationLink = friendsAfterInvite.getByRole('link', { name: 'Camille Test' });
    await expect(invitedRelationLink).toBeVisible();
    await invitedRelationLink.click();

    await expect(page.getByRole('heading', { name: 'Camille Test' })).toBeVisible();

    await page.getByRole('button', { name: 'Retirer de mes amis' }).click();
    await expect(page).toHaveURL(/\/cercle$/);
    await expect(page.locator('section[aria-labelledby="friends-title"]')).not.toContainText(
      'Camille Test',
    );
  });
});
