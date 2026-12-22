import { expect, test } from '@playwright/test';
import { openAddFriend } from './circle-helpers';

const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('private invite replay safety', () => {
  test.skip(!password, 'Synthetic E2E account credentials are required');

  test.beforeEach(async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill('ptest04@myrte.local');
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
  });

  test('two same-tick clicks create only one invitation and display the verified token', async ({
    page,
  }) => {
    let createCount = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_friend_invite'),
      async (route) => {
        createCount += 1;
        await new Promise((resolve) => setTimeout(resolve, 100));
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              token: 'a'.repeat(64),
              expires_at: '2026-10-22T16:00:00+00:00',
            },
          ]),
        });
      },
    );

    await page.goto('/cercle');
    await openAddFriend(page);
    await expect(page.getByRole('heading', { name: 'Cercle' })).toBeVisible();
    // Le contenu du Cercle se charge après le titre : attendre le bouton avant de cliquer.
    await expect(page.getByRole('button', { name: 'Créer une invitation privée' })).toBeEnabled();
    await page.evaluate(() => {
      const button = Array.from(document.querySelectorAll('button')).find(
        (item) => item.textContent === 'Créer une invitation privée',
      );
      if (!button) throw new Error('invite_button_missing');
      button.click();
      button.click();
    });

    await expect(page.getByText('Invitation privée créée.', { exact: false })).toBeVisible();
    await expect(page.getByText('a'.repeat(64), { exact: true })).toBeVisible();
    expect(createCount).toBe(1);
  });

  test('an uncertain creation can refresh active invites without creating another token', async ({
    page,
  }) => {
    let createCount = 0;
    let listingCount = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/get_active_friend_invites'),
      (route) => {
        listingCount += 1;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(
            listingCount === 1
              ? []
              : [
                  {
                    id: '11111111-1111-4111-8111-111111111111',
                    created_at: '2026-10-15T16:00:00+00:00',
                    expires_at: '2026-10-22T16:00:00+00:00',
                    used_count: 0,
                    max_uses: 1,
                  },
                ],
          ),
        });
      },
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_friend_invite'),
      async (route) => {
        createCount += 1;
        await route.abort('failed');
      },
    );
    await page.goto('/cercle');
    await openAddFriend(page);
    await expect(page.getByRole('button', { name: 'Créer une invitation privée' })).toBeEnabled();
    await page.getByRole('button', { name: 'Créer une invitation privée' }).click();
    await expect(page.getByRole('alert')).toContainText('n’a pas pu être confirmée');
    await expect(page.getByText('Code temporaire :')).toHaveCount(0);
    expect(createCount).toBe(1);
    await expect(page.getByRole('button', { name: 'Créer une invitation privée' })).toBeEnabled();

    await page.getByRole('button', { name: 'Actualiser les invitations' }).click();
    await expect(page.getByRole('status')).toContainText('Liste des invitations actualisée.');
    await expect(page.getByText('Invitation valable jusqu’au', { exact: false })).toBeVisible();
    expect(listingCount).toBeGreaterThanOrEqual(2);
    expect(createCount).toBe(1);
  });

  test('invalid successful server payload never becomes a shareable invite', async ({ page }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_friend_invite'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([{ token: 'FAKE-SHORT-TOKEN', expires_at: null }]),
        }),
    );
    await page.goto('/cercle');
    await openAddFriend(page);
    await page.getByRole('button', { name: 'Créer une invitation privée' }).click();
    await expect(page.getByRole('alert')).toContainText('n’a pas fourni de code utilisable');
    await expect(page.getByText('Code temporaire :')).toHaveCount(0);
  });
});
