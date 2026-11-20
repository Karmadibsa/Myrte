import { expect, test, type Page } from '@playwright/test';

const password = process.env.MYRTE_E2E_PASSWORD;
const requesterEmail = 'ptest04@myrte.local';
const recipientEmail = 'ptest05@myrte.local';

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

test.describe('social support request lifecycle', () => {
  test.skip(!password, 'MYRTE_E2E_PASSWORD is required');

  test('close friend can receive, answer and let requester close a support request', async ({
    page,
  }) => {
    await login(page, requesterEmail);
    await page.goto('/cercle');
    await expect(page.getByRole('heading', { name: 'Cercle' })).toBeVisible();

    const sentSection = page.locator('section[aria-labelledby="sent-support-title"]');

    for (let index = 0; index < 20; index += 1) {
      const openRequests = sentSection.getByRole('button', { name: 'Fermer la demande' });
      if ((await openRequests.count()) === 0) break;
      await openRequests.first().click();
      await expect(page.getByRole('status')).toContainText('Demande fermée.');
    }

    const supportSection = page.locator('section[aria-labelledby="support-title"]');
    await expect(supportSection.getByLabel('Inès Test')).toBeVisible();
    await expect(
      supportSection.locator('textarea, input[type="text"], input:not([type])'),
    ).toHaveCount(0);

    await supportSection.getByLabel('Inès Test').check();
    await supportSection.getByRole('button', { name: 'Envoyer la demande' }).click();
    await expect(page.getByRole('status')).toContainText('Demande d’encouragement envoyée.');

    const createdRequest = sentSection
      .locator('li')
      .filter({
        has: sentSection.getByRole('button', { name: 'Fermer la demande' }),
      })
      .first();
    await expect(createdRequest).toContainText('0/1 réponse');

    await logout(page);
    await login(page, recipientEmail);
    await page.goto('/cercle');

    const inboxSection = page.locator('section[aria-labelledby="support-inbox-title"]');
    const actionableRequest = inboxSection
      .locator('li')
      .filter({ hasText: 'Noé Test a demandé un encouragement.' })
      .filter({ has: page.getByRole('button', { name: 'Courage' }) })
      .first();

    await expect(actionableRequest).toBeVisible();
    await actionableRequest.getByRole('button', { name: 'Courage' }).click();
    await expect(page.getByRole('status')).toContainText('Réponse envoyée.');

    const answeredRequest = inboxSection
      .locator('li')
      .filter({ hasText: 'Noé Test a demandé un encouragement.' })
      .first();
    await expect(answeredRequest).toContainText('Réponse : courage.');

    await logout(page);
    await login(page, requesterEmail);
    await page.goto('/cercle');

    const answeredSentRequest = sentSection
      .locator('li')
      .filter({ hasText: '1/1 réponse' })
      .filter({ has: page.getByRole('button', { name: 'Fermer la demande' }) })
      .first();

    await expect(answeredSentRequest).toBeVisible();
    await answeredSentRequest.getByRole('button', { name: 'Fermer la demande' }).click();
    await expect(page.getByRole('status')).toContainText('Demande fermée.');

    await expect(sentSection.locator('li').first()).toContainText('fermée');
  });
});
