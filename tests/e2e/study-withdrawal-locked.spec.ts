import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('study withdrawal must not dispatch twice', () => {
  test.skip(!email || !password, 'Only synthetic E2E credentials supported');

  test('holds one request during a delayed response and preserves confirmation', async ({
    page,
  }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({ onboarding_completed_at: '2026-10-16T09:00:00.000Z' }),
        }),
    );

    let withdrawn = false;
    let withdrawCount = 0;
    let releaseResponse!: () => void;
    const responseGate = new Promise<void>((resolve) => {
      releaseResponse = resolve;
    });
    await page.route(
      (url) => url.pathname.endsWith('/rpc/get_my_study_context'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              participant_code: 'STUDY-SYNTHETIC-ONLY',
              study_version: 'test',
              app_version_at_entry: 'test',
              enrolled_at: '2026-10-01T09:00:00.000Z',
              consent_verified_at: '2026-10-01T09:00:00.000Z',
              research_data_allowed: true,
              withdrawn_at: withdrawn ? '2026-10-16T12:00:00.000Z' : null,
              study_completed_at: null,
            },
          ]),
        }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/get_my_study_actions'),
      (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/withdraw_from_study'),
      async (route) => {
        withdrawCount += 1;
        await responseGate;
        withdrawn = true;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: '[{"withdrawn_at":"2026-10-16T12:00:00.000Z","already_withdrawn":false}]',
        });
      },
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/etude');
    await expect(page.getByText('STUDY-SYNTHETIC-ONLY')).toBeVisible();

    try {
      page.once('dialog', (dialog) => dialog.accept());
      await page.getByRole('button', { name: 'Me retirer de l’étude' }).click();
      await expect.poll(() => withdrawCount).toBe(1);
      await expect(page.getByRole('button', { name: 'Enregistrement…' })).toBeDisabled();
      expect(withdrawCount).toBe(1);
    } finally {
      releaseResponse();
    }

    await expect(page.getByText('Retirée', { exact: true })).toBeVisible();
    await expect(page.getByText('Votre retrait de l’étude est enregistré.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Me retirer de l’étude' })).toHaveCount(0);
    expect(withdrawCount).toBe(1);
  });
});
