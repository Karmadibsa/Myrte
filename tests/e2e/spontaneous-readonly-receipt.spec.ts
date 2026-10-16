import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const activityId = 'e3333333-3333-4333-8333-333333333333';
const receiptSessionId = 'e4444444-4444-4444-8444-444444444444';

test.describe('read-only recovery of uncertain spontaneous session', () => {
  test.skip(!email || !password, 'Synthetic E2E credentials required');

  test('no match remains inconclusive; a matching receipt confirms without re-sending', async ({ page }) => {
    await page.route(url => url.pathname.endsWith('/rest/v1/profiles'), route =>
      route.fulfill({ status: 200, contentType: 'application/vnd.pgrst.object+json',
        body: JSON.stringify({ onboarding_completed_at: '2026-10-16T09:00:00Z' }),
      }));
    await page.route(url => url.pathname.endsWith('/rest/v1/activity_types'), route =>
      route.fulfill({ status: 200, contentType: 'application/json',
        body: JSON.stringify([{
          id: activityId, label: 'Marche synthétique', is_system: true, owner_user_id: null,
        }]),
      }));

    let creates = 0;
    let reads = 0;
    let available = false;
    await page.route(url => url.pathname.endsWith('/rpc/create_spontaneous_session_idempotent'), route => {
      creates += 1;
      return route.abort('failed');
    });
    await page.route(url => url.pathname.endsWith('/rest/v1/sessions'), route => {
      reads += 1;
      // The query must use the originating idempotency identifier and origin.
      expect(route.request().url()).toContain('client_request_id=');
      expect(route.request().url()).toContain('origin=');
      return route.fulfill({
        status: 200, contentType: 'application/vnd.pgrst.object+json',
        body: available
          ? JSON.stringify({
            id: receiptSessionId, origin: 'spontaneous',
            client_request_id: 'e5555555-5555-4555-8555-555555555555',
          }) : 'null',
      });
    });

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await page.goto('/seances/spontanee');

    await expect(page.getByLabel('Durée réelle (min)')).toBeEnabled();
    await page.getByLabel('Durée réelle (min)').fill('38');
    await page.getByRole('button', { name: 'Enregistrer l’activité' }).click();
    const verify = page.getByRole('button', { name: 'Vérifier sur le serveur, sans nouvel envoi' });
    await expect(verify).toBeVisible();
    await verify.click();
    await expect(page.getByText(/Cette vérification ne retrouve pas encore l’activité/)).toBeVisible();
    expect(creates).toBe(1);
    expect(reads).toBe(1);

    available = true;
    await verify.click();
    await expect(page).toHaveURL(new RegExp('/seances/' + receiptSessionId + '$'));
    expect(creates).toBe(1);
    expect(reads).toBe(2);
  });
});
