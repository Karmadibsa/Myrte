import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const activityId = 'e3333333-3333-4333-8333-333333333333';
const receiptSessionId = 'e4444444-4444-4444-8444-444444444444';

test.describe('read-only recovery of uncertain spontaneous session', () => {
  test.skip(!email || !password, 'Synthetic E2E credentials required');

  test('no match remains inconclusive; a matching receipt confirms without re-sending', async ({
    page,
  }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({ onboarding_completed_at: '2026-10-16T09:00:00Z' }),
        }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/activity_types'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: activityId,
              label: 'Marche synthétique',
              is_system: true,
              owner_user_id: null,
            },
          ]),
        }),
    );

    let creates = 0;
    let reads = 0;
    let originalRequestId: string | null = null;
    let receiptMode: 'none' | 'wrong-account' | 'matching' = 'none';
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_spontaneous_session_idempotent'),
      (route) => {
        creates += 1;
        const body = route.request().postDataJSON() as { p_client_request_id: string };
        originalRequestId = body.p_client_request_id;
        return route.abort('failed');
      },
    );
    await page.route(
      // Seules les lectures de reçu (filtrées par identifiant de requête) sont simulées :
      // l'écran lit aussi d'autres séances, qui ne sont pas l'objet de ce test.
      (url) =>
        url.pathname.endsWith('/rest/v1/sessions') && url.searchParams.has('client_request_id'),
      (route) => {
        reads += 1;
        // The query must use the originating idempotency identifier and origin.
        const query = new URL(route.request().url()).searchParams;
        expect(originalRequestId).toBeTruthy();
        expect(query.get('client_request_id')).toBe('eq.' + originalRequestId);
        expect(query.get('origin')).toBe('eq.spontaneous');
        const ownerFilter = query.get('user_id');
        expect(ownerFilter).toMatch(/^eq\.[0-9a-f-]{36}$/i);
        expect((query.get('select') ?? '').split(',')).toEqual(
          expect.arrayContaining(['id', 'user_id', 'origin', 'client_request_id']),
        );
        return route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body:
            receiptMode === 'none'
              ? 'null'
              : JSON.stringify({
                  id: receiptSessionId,
                  user_id:
                    receiptMode === 'matching'
                      ? ownerFilter?.slice(3)
                      : ownerFilter?.slice(3) === '11111111-1111-4111-8111-111111111111'
                        ? '22222222-2222-4222-8222-222222222222'
                        : '11111111-1111-4111-8111-111111111111',
                  origin: 'spontaneous',
                  client_request_id: originalRequestId,
                }),
        });
      },
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/seances/spontanee');

    await expect(page.getByLabel('Durée réelle (min)')).toBeEnabled();
    await page.getByLabel('Durée réelle (min)').fill('38');
    await page.getByRole('button', { name: 'Enregistrer l’activité' }).click();
    const verify = page.getByRole('button', { name: 'Vérifier sur le serveur, sans nouvel envoi' });
    await expect(verify).toBeVisible();
    await verify.click();
    await expect(
      page.getByText(/Cette vérification ne retrouve pas encore l’activité/),
    ).toBeVisible();
    expect(creates).toBe(1);
    expect(reads).toBe(1);

    receiptMode = 'wrong-account';
    await verify.click();
    await expect(
      page.getByText(/Cette vérification ne retrouve pas encore l’activité/),
    ).toBeVisible();
    expect(creates).toBe(1);
    expect(reads).toBe(2);

    receiptMode = 'matching';
    await verify.click();
    await expect(page).toHaveURL(new RegExp('/seances/' + receiptSessionId + '$'));
    expect(creates).toBe(1);
    expect(reads).toBe(3);
  });
});
