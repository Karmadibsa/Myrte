import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { settle } from './settle';

const password = process.env.MYRTE_E2E_PASSWORD;
const email = 'ptest02@myrte.local';

// Study RPCs are mocked: a shared fixture must never join or leave the study.
async function mockOverview(page: Page, change: Record<string, unknown>) {
  await page.route(
    (url) => url.pathname.endsWith('/rpc/get_my_study_overview'),
    (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          enrollment: 'closed',
          notice_version: 'notice-v2',
          participating: false,
          withdrawn: false,
          due: null,
          completed: [],
          targets: null,
          ...change,
        }),
      }),
  );
}

async function signIn(page: Page) {
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe').fill(password!);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).not.toHaveURL(/\/connexion$/);
}

const due = {
  milestone: 'J0',
  kind: 'initial',
  available_until: '2027-02-24',
  can_defer: true,
  deferred: false,
};

test.describe('study enrolment and questionnaires', () => {
  test.skip(!password, 'MYRTE_E2E_PASSWORD is required');

  test('joins only after both consents, never pre-checked', async ({ page }) => {
    await mockOverview(page, { enrollment: 'open' });
    await page.route(
      (url) => url.pathname.endsWith('/rpc/get_my_study_context'),
      (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    );
    const sent: unknown[] = [];
    await page.route(
      (url) => url.pathname.endsWith('/rpc/join_study'),
      (route) => {
        sent.push(route.request().postDataJSON());
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: '{"participant_code":"P01","already":false}',
        });
      },
    );
    await signIn(page);
    await page.goto('/etude');
    const boxes = page.getByRole('checkbox');
    await expect(boxes).toHaveCount(2);
    await expect(boxes.nth(0)).not.toBeChecked();
    await expect(boxes.nth(1)).not.toBeChecked();
    await boxes.nth(0).check();
    await page.getByRole('button', { name: 'Participer à l’étude' }).click();
    await expect(page.getByRole('alert')).toContainText('les deux cases');
    expect(sent).toHaveLength(0);
    await boxes.nth(1).check();
    await page.getByRole('button', { name: 'Participer à l’étude' }).click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toMatchObject({
      p_adult_and_informed: true,
      p_data_consent: true,
      p_notice_version: 'notice-v2',
    });
  });

  test('keeps every answer when sending fails, then confirms', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mockOverview(page, {
      participating: true,
      due,
      targets: { weekly_sessions: 2, goals: [] },
    });
    let payload: { p_answers: Record<string, unknown> } | null = null;
    let failOnce = true;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/submit_my_questionnaire'),
      (route) => {
        if (failOnce) {
          failOnce = false;
          return route.abort('failed');
        }
        payload = route.request().postDataJSON() as { p_answers: Record<string, unknown> };
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: '{"milestone":"J0","submitted_at":"2027-02-12T10:00:00Z","already":false}',
        });
      },
    );
    // L'objectif demandé d'abord : création simulée, aucun compte partagé n'est modifié.
    const goals: Record<string, unknown>[] = [];
    await page.route(
      (url) => url.pathname.endsWith('/rpc/get_my_goals'),
      (route) => route.fulfill({ status: 200, contentType: 'application/json', json: goals }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_my_goal'),
      (route) => {
        const sent = route.request().postDataJSON() as Record<string, unknown>;
        goals.push({
          id: '99999999-9999-4999-8999-999999999999',
          category: sent.p_category,
          title: sent.p_title,
          unit: null,
          start_value: null,
          current_value: null,
          target_value: null,
          deadline_mode: 'own_pace',
          flexible_period: null,
          due_on: null,
          status: 'active',
          visibility: 'private',
          entries: [],
        });
        return route.fulfill({ status: 200, contentType: 'application/json', json: goals[0] });
      },
    );
    await signIn(page);
    // /accueil renverrait directement vers le questionnaire J0 (porte de l'étude).
    await page.goto('/etude');
    await page.getByRole('link', { name: 'Répondre au questionnaire' }).click();
    // Pas de questionnaire sans objectif, et aucun type choisi d'avance.
    await expect(page.getByRole('heading', { name: 'D’abord, votre objectif' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Commencer' })).toHaveCount(0);
    await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
    await settle(page);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.getByRole('radio', { name: /Régularité/ }).click();
    // Aucun nombre de séances en exemple : B1 en demande un juste après.
    await expect(page.getByRole('button', { name: /\d+ séances/ })).toHaveCount(0);
    await page.getByRole('button', { name: 'Garder un rythme qui me convient' }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();
    await page.getByRole('button', { name: 'Ajouter cet objectif' }).click();
    await expect(page.getByRole('heading', { name: 'Objectif noté' })).toBeVisible();
    expect(goals).toHaveLength(1);
    await page.getByRole('button', { name: 'Continuer vers le questionnaire' }).click();
    await page.getByRole('button', { name: 'Commencer' }).click();

    // Related questions share a screen; nothing is sent until each one is answered.
    const question = page.locator('#q-question');
    await expect(question).toHaveText('Pour vous situer');
    await expect(question).toBeFocused();
    await page.getByRole('radio', { name: '25 à 34 ans', exact: true }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();
    await expect(page.getByRole('alert')).toContainText('Il reste une réponse sur cet écran');
    await page.getByRole('radio', { name: 'Je préfère ne pas répondre', exact: true }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();

    await expect(question).toHaveText('Votre pratique');
    await page
      .getByRole('radio', { name: 'Je pratique de façon irrégulière', exact: true })
      .click();
    await page.getByRole('radio', { name: '1 par semaine', exact: true }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();

    // Several answers are possible here, none is required.
    await expect(question).toHaveText('Qu’est-ce qui vous freine d’habitude ?');
    await page.getByRole('button', { name: 'Passer', exact: true }).click();

    // Sliders start empty: no position is suggested.
    for (const title of ['Votre organisation', 'Quand une séance saute', 'Votre motivation']) {
      await expect(question).toHaveText(title);
      const sliders = page.getByRole('slider');
      for (let index = 0; index < (await sliders.count()); index += 1) {
        await expect(sliders.nth(index)).toHaveAttribute('aria-valuetext', 'Pas encore de réponse');
        await sliders.nth(index).focus();
        await page.keyboard.press('Enter');
      }
      await page.getByRole('button', { name: 'Continuer' }).click();
    }

    await expect(question).toContainText('Votre semaine-type prévoit 2 séances.');
    await page.locator('.sld-ticks button', { hasText: '7' }).click({ force: true });
    const size = await page.evaluate(() => ({
      w: document.documentElement.scrollWidth,
      h: document.documentElement.scrollHeight,
    }));
    expect(size.w).toBeLessThanOrEqual(390);
    expect(size.h).toBeLessThanOrEqual(844);

    await page.getByRole('button', { name: 'Envoyer mes réponses' }).click();
    await expect(page.getByRole('alert')).toContainText('Vos réponses restent sur cet écran');
    await expect(page.getByRole('slider')).toHaveValue('7');
    await page.getByRole('button', { name: 'Envoyer mes réponses' }).click();
    await expect(page.getByRole('heading', { name: 'Merci' })).toBeVisible();
    expect(payload!.p_answers).toMatchObject({
      age_band: '25_34',
      a1: 3,
      a7: 3,
      b1: 7,
      obstacles: [],
    });
  });
});
