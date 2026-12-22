import { expect, test, type Page } from '@playwright/test';

const password = process.env.MYRTE_E2E_PASSWORD;
const resultEmail = 'ptest05@myrte.local';

function mondayIsoDate() {
  const value = new Date();
  value.setHours(12, 0, 0, 0);
  const day = value.getDay() || 7;
  value.setDate(value.getDate() - day + 1);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const date = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${date}`;
}

async function login(page: Page) {
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(resultEmail);
  await page.getByLabel('Mot de passe').fill(password!);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).not.toHaveURL(/\/connexion$/);
}

async function createPlannedSession(page: Page, duration: number, marker: string) {
  await page.goto('/semaine');
  await expect(page.getByRole('heading', { name: 'Ma semaine' })).toBeVisible();

  await page.waitForLoadState('networkidle');
  const sessionLinks = page.locator('a[href^="/seances/"]');
  const beforeHrefs = await sessionLinks.evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute('href')).filter((href): href is string => Boolean(href)),
  );

  await page.getByRole('button', { name: 'Prévoir une séance', exact: true }).click();
  const form = page.locator('form').filter({
    has: page.getByRole('heading', { name: 'Prévoir une séance' }),
  });

  await form.getByLabel('Précision').selectOption({ label: 'Jour' });
  await form.getByLabel('Date').fill(mondayIsoDate());
  await form.getByLabel('Durée prévue (min)').fill(String(duration));
  await form.getByLabel('Note d’intention').fill(marker);
  await form.getByRole('button', { name: 'Ajouter' }).click();

  let newHrefs: string[] = [];
  await expect
    .poll(async () => {
      const currentHrefs = await sessionLinks.evaluateAll((nodes) =>
        nodes
          .map((node) => node.getAttribute('href'))
          .filter((href): href is string => Boolean(href)),
      );
      newHrefs = currentHrefs.filter((href) => !beforeHrefs.includes(href));
      return newHrefs.length;
    })
    .toBeGreaterThan(0);

  // La séance créée est la seule à proposer le formulaire de résultat : on essaie
  // chaque nouveau lien jusqu'à trouver celle-ci (la liste peut contenir d'autres
  // séances déjà réalisées du même jour).
  const heading = page.getByRole('heading', { name: 'Comment s’est passée votre séance ?' });
  for (const href of newHrefs) {
    await page.goto(href);
    const found = await heading
      .waitFor({ state: 'visible', timeout: 8000 })
      .then(() => true)
      .catch(() => false);
    if (found) return;
  }
  throw new Error('e2e_result_session_link_not_found');
}

test.describe('planned session results', () => {
  test.skip(!password, 'MYRTE_E2E_PASSWORD is required');

  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('refuses to record a result when nothing was chosen', async ({ page }) => {
    await createPlannedSession(page, 30, 'E2E — aucun choix');

    // Aucune issue choisie : rien n'est coché et il n'y a rien à enregistrer
    // (pas de « comme prévu » par défaut).
    const save = page.getByRole('button', { name: 'Enregistrer', exact: true });
    for (const radio of await page.getByRole('radio').all()) await expect(radio).not.toBeChecked();
    await expect(save).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Après la séance' })).toHaveCount(0);

    // Choisir une issue replie la liste sur la réponse et ouvre la suite.
    await page.getByLabel('Annulée').check();
    await expect(page.getByRole('radio')).toHaveCount(1);
    await expect(save).toBeEnabled();

    // La réponse reste modifiable.
    await page.getByRole('button', { name: 'Changer de réponse' }).click();
    await expect(page.getByLabel('Annulée')).toBeChecked();
    await expect(page.getByRole('radio')).toHaveCount(6);
    await expect(page.getByRole('radio', { name: /J’ai fait plus/ })).not.toBeChecked();
    await expect(page.getByRole('radio', { name: /Repos choisi/ })).not.toBeChecked();
  });

  test('records an as-planned result without reasons', async ({ page }) => {
    await createPlannedSession(page, 30, 'E2E — résultat comme prévu');

    await expect(page.getByLabel('Raison principale')).toHaveCount(0);
    let results = 0;
    page.on('request', (request) => {
      if (
        request.method() === 'POST' &&
        request.url().includes('/rpc/record_session_result_idempotent')
      )
        results += 1;
    });
    await page.getByRole('button', { name: 'Fait comme prévu', exact: true }).click();

    // La séance est déjà enregistrée ; le ressenti se propose aussitôt, sans rien de rempli.
    await expect(
      page.getByRole('heading', { name: 'C’est enregistré. Comment c’était ?' }),
    ).toBeFocused();
    await expect(page.getByText('Pas encore de réponse. Touchez un chiffre.')).toBeVisible();
    await expect(page.getByLabel('Durée réelle (min)')).toHaveValue('');
    const add = page.getByRole('button', { name: 'Ajouter', exact: true });
    await expect(add).toBeDisabled();

    await page.getByLabel('Durée réelle (min)').fill('30');
    await page.getByLabel('Ressenti après la séance (-5 à +5)').fill('3');

    // Panne réseau : les réponses restent là pour un nouvel essai.
    await page.route('**/rpc/add_my_session_measures', (route) => route.abort('failed'), {
      times: 1,
    });
    await add.click();
    await expect(page.getByRole('alert')).toContainText('La séance, elle, est bien enregistrée');
    await expect(page.getByLabel('Durée réelle (min)')).toHaveValue('30');
    await add.click();

    await expect(page.getByText('Vos réponses sont ajoutées à la séance.')).toBeVisible();
    await expect(page.getByText('30 min', { exact: true }).last()).toBeVisible();
    await expect(page.getByRole('definition').filter({ hasText: /^3$/ })).toBeVisible();
    expect(results).toBe(1);

    await expect(page.getByText('Réalisée comme prévu', { exact: false })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Après la séance' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Raisons renseignées' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Adaptations renseignées' })).toHaveCount(0);
  });

  test('records an as-planned result in one tap', async ({ page }) => {
    await createPlannedSession(page, 35, 'E2E — fait en un geste');
    await page.getByRole('button', { name: 'Fait comme prévu', exact: true }).click();
    await page.getByRole('button', { name: 'Passer', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Comment c’était/ })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Après la séance' })).toBeVisible();
    await expect(page.getByText('Réalisée comme prévu', { exact: false })).toBeVisible();
  });

  test('adds the feeling to a result kept offline, and sends the session once', async ({
    page,
    context,
  }) => {
    await createPlannedSession(page, 40, 'E2E — ressenti hors ligne');
    const sent: { p_feeling_score?: number | null; p_actual_duration_minutes?: number | null }[] =
      [];
    page.on('request', (request) => {
      if (
        request.method() === 'POST' &&
        request.url().includes('/rpc/record_session_result_idempotent')
      )
        sent.push(request.postDataJSON());
    });

    await context.setOffline(true);
    await page.getByRole('button', { name: 'Fait comme prévu', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'C’est enregistré. Comment c’était ?' }),
    ).toBeVisible();
    await page.getByLabel('Ressenti après la séance (-5 à +5)').fill('-2');
    await page.getByLabel('Durée réelle (min)').fill('41');
    // Une distance illisible est signalée, jamais perdue en silence.
    await page.getByLabel('Distance réelle (km)').fill('7,5555');
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('distance en kilomètres');
    await page.getByLabel('Distance réelle (km)').fill('');
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await expect(page.getByText('Vos réponses sont ajoutées à la séance.')).toBeVisible();
    expect(sent).toHaveLength(0);

    await context.setOffline(false);
    await expect.poll(() => sent.length, { timeout: 20_000 }).toBe(1);
    expect(sent[0]).toMatchObject({ p_feeling_score: -2, p_actual_duration_minutes: 41 });

    await expect(async () => {
      await page.reload();
      await expect(page.getByRole('heading', { name: 'Après la séance' })).toBeVisible({
        timeout: 4000,
      });
    }).toPass({ timeout: 20_000 });
    await expect(page.getByText('41 min', { exact: true })).toBeVisible();
    await expect(page.getByRole('definition').filter({ hasText: /^-2$/ })).toBeVisible();
    expect(sent).toHaveLength(1);
  });

  test('records an adapted result only after an explicit adaptation is selected', async ({
    page,
  }) => {
    await createPlannedSession(page, 45, 'E2E — résultat adapté');

    await page.getByLabel('Réalisée avec adaptation').check();
    await page.getByLabel('Durée', { exact: true }).check();
    await page.getByLabel('Durée réelle (min)').fill('25');
    await page.getByLabel('Ressenti après la séance (-5 à +5)').fill('-1');
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();

    await expect(page.getByText('Réalisée avec adaptation', { exact: false })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Après la séance' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Adaptations renseignées' })).toBeVisible();
    await expect(page.getByText('25 min', { exact: true })).toBeVisible();
  });

  test('records a cancellation without feeling or actual measurements', async ({ page }) => {
    await createPlannedSession(page, 50, 'E2E — résultat annulé');

    await page.getByLabel('Annulée').check();

    await expect(page.getByLabel('Durée réelle (min)')).toHaveCount(0);
    await expect(page.getByLabel('Distance réelle (km)')).toHaveCount(0);
    await expect(page.getByLabel('Ressenti après la séance (-5 à +5)')).toHaveCount(0);

    const primaryReason = page.getByLabel('Raison principale');
    await primaryReason.selectOption({ index: 1 });
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();

    await expect(page.getByText('Annulée', { exact: false })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Après la séance' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Raisons renseignées' })).toBeVisible();
  });

  test('keeps a session label at once, without answering the session', async ({ page }) => {
    await createPlannedSession(page, 44, 'E2E — étiquette de séance');
    await page.getByText('Type de séance (facultatif)').click();
    const label = page.getByRole('group', { name: 'Type de séance' }).getByRole('button').first();
    await label.click();
    await expect(page.getByText('Précisions enregistrées.')).toBeVisible();
    const name = (await label.textContent())!.trim();

    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Comment s’est passée votre séance ?' }),
    ).toBeVisible();
    await expect(page.locator('summary').filter({ hasText: name })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Fait comme prévu', exact: true })).toBeVisible();
  });

  test('replaces a planned session instead of counting a second activity', async ({ page }) => {
    await createPlannedSession(page, 52, `Synthetic replacement ${Date.now()}`);
    const plannedUrl = page.url();
    const plannedId = plannedUrl.split('/').pop()!;

    const spontaneousCreations: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/rpc/create_spontaneous_session'))
        spontaneousCreations.push(request.url());
    });

    await page.goto('/seances/spontanee');
    const activity = page.getByRole('combobox', { name: /^Activité/ });
    await expect(activity).toBeEnabled();
    await page.getByText('À la place d’une séance prévue ?').click();
    const choices = page.locator('form ul button');
    await expect(choices.first()).toBeVisible();
    // Une activité différente de toutes celles prévues, pour vérifier « Activité ».
    const planned = await choices.locator('strong').allTextContents();
    const labels = await activity.locator('option').allTextContents();
    const other = labels.find((label) => !planned.includes(label.trim()))!;
    await activity.selectOption({ label: other.trim() });
    await page.getByLabel('Durée réelle (min)').fill('41');

    // Plusieurs séances peuvent attendre une réponse : on retrouve la nôtre par son adresse.
    let found = false;
    for (let index = 0; index < (await choices.count()); index += 1) {
      await choices.nth(index).click();
      await expect(
        page.getByRole('heading', { name: 'Comment s’est passée votre séance ?' }),
      ).toBeVisible();
      if (page.url().endsWith(plannedId)) {
        found = true;
        break;
      }
      await page.goto('/seances/spontanee');
      await expect(activity).toBeEnabled();
      await activity.selectOption({ label: other.trim() });
      await page.getByLabel('Durée réelle (min)').fill('41');
      await page.getByText('À la place d’une séance prévue ?').click();
      await expect(choices.first()).toBeVisible();
    }
    expect(found).toBe(true);

    await expect(page.getByRole('checkbox', { name: 'Activité' })).toBeChecked();
    await expect(page.getByLabel('Durée réelle (min)')).toHaveValue('41');
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect(page.locator('section[aria-labelledby="actual-title"]')).toContainText('41 min');
    expect(page.url()).toContain(plannedId);
    expect(spontaneousCreations).toEqual([]);
  });
});
