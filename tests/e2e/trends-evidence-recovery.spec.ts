import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const trendId = 'c1111111-1111-4111-8111-111111111111';

test.describe('trend evidence recovery and non-misleading empty states', () => {
  test.skip(!email || !password, 'Synthetic local E2E account required');

  test('distinguishes unavailable trends and proofs from genuinely empty data', async ({
    page,
  }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({ onboarding_completed_at: '2026-10-16T10:00:00.000Z' }),
        }),
    );

    let listCalls = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/trends'),
      (route) => {
        listCalls += 1;
        if (listCalls === 1) return route.abort('failed');
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: trendId,
              user_id: '00000000-0000-4000-8000-000000000001',
              title: 'Constat synthétique',
              statement: 'La régularité évolue de façon variable.',
              numerator: 3,
              denominator: 5,
              status: 'viewed',
            },
          ]),
        });
      },
    );

    let evidenceCalls = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/get_trend_evidence_details'),
      (route) => {
        evidenceCalls += 1;
        if (evidenceCalls === 1) return route.abort('failed');
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              evidence_id: 'c2222222-2222-4222-8222-222222222222',
              evidence_type: 'planning',
              session_id: null,
              activity_label: 'Marche synthétique',
              session_date: '2026-10-10',
              planning_event_type: 'adaptation',
              reason_label: 'Organisation synthétique',
            },
          ]),
        });
      },
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/suivi/tendances');

    await expect(page.getByRole('heading', { name: 'Tendances' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Réessayer le chargement' })).toBeVisible();
    await expect(page.getByText('Aucune tendance suffisamment étayée pour le moment.')).toHaveCount(
      0,
    );

    await page.getByRole('button', { name: 'Réessayer le chargement' }).click();
    await expect(page.getByText('Constat synthétique')).toBeVisible();
    await page.getByRole('button', { name: 'Voir les preuves' }).click();

    await expect(page.getByText(/Impossible de vérifier les éléments/)).toBeVisible();
    await expect(page.getByText('Aucun détail de preuve disponible.')).toHaveCount(0);

    await page.getByRole('button', { name: 'Réessayer les preuves' }).click();
    await expect(page.getByText(/Marche synthétique/)).toBeVisible();
    await expect(page.getByText(/Organisation synthétique/)).toBeVisible();
    expect(listCalls).toBe(2);
    expect(evidenceCalls).toBe(2);
  });
});
