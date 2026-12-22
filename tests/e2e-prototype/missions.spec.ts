import type { Page } from '@playwright/test';
import { app, expect, goTo, PHONE, test } from './helpers';

test.use(PHONE);

const panel = (page: Page) => page.getByRole('complementary', { name: 'Missions de test' });

async function startGuided(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    if (window.parent !== window || localStorage.getItem('myrte.maquette.ui.v1')) return;
    localStorage.setItem('myrte.maquette.ui.v1', JSON.stringify({ missions: true }));
  });
  await page.goto('/demo');
  await panel(page)
    .getByRole('button', { name: /Tester Myrte/ })
    .click();
  await panel(page).getByText('J’ai compris et j’accepte que mon test soit enregistré.').click();
  await panel(page)
    .getByRole('button', { name: /Test guidé/ })
    .click();
}

const rate = (page: Page, note: string) =>
  panel(page)
    .getByRole('radio', { name: note })
    .or(panel(page).getByRole('button', { name: note, exact: true }))
    .first()
    .click();

async function succeed(page: Page, mission: number): Promise<void> {
  await expect(panel(page)).toContainText(`Mission ${mission} sur 8`);
  await expect(panel(page)).toContainText('Réussi !');
  await rate(page, '6');
  await expect(panel(page)).toContainText(
    mission === 8 ? 'Missions terminées' : `Mission ${mission + 1} sur 8`,
  );
}

async function signIn(page: Page): Promise<void> {
  const frame = app(page);
  await frame.getByLabel('Adresse e-mail').fill('sam@example.org');
  await frame.locator('input[type=password]').fill('Motdepasse123!');
  await frame.getByRole('button', { name: 'Se connecter' }).click();
}

test('mission 1 : créer son compte dans la vraie application', async ({ page }) => {
  test.slow();
  await startGuided(page);
  await page.getByRole('button', { name: 'Parcours d’inscription' }).click();
  const frame = app(page);
  const press = (name: string) =>
    frame.getByRole('button', { name }).or(frame.getByRole('link', { name })).first().click();
  await press('Suivant');
  await press('Suivant');
  await press('Créer mon compte');
  await expect(page.getByText('Aucun e-mail n’est envoyé')).toBeVisible();
  await frame.getByLabel('Adresse e-mail').fill('sam@example.org');
  for (const field of await frame.locator('input[type=password]').all())
    await field.fill('Motdepasse123!');
  for (const box of await frame.getByRole('checkbox').all()) await box.check();
  await frame.locator('form button[type=submit]').click();
  await expect(frame.getByText('Vérifiez votre boîte mail')).toBeVisible();
  await press('Se connecter');
  await signIn(page);
  for (let step = 0; step < 3; step += 1) await press('Lire la suite');
  await press('Continuer sans participer à l’étude');
  await frame.getByLabel('Nom ou pseudo').fill('Prénom inventé');
  await frame.getByRole('radio', { name: 'Ma pratique est irrégulière' }).check();
  await press('Continuer');
  await press('Continuer');
  await frame.getByLabel('Minimum réaliste de séances/semaine').fill('1');
  await frame.getByLabel('Rythme normal souhaité').fill('2');
  await press('Continuer');
  await press('Terminer');
  await succeed(page, 1);

  // La mission suivante se passe dans le compte d'Axel, déjà rempli.
  await expect(frame.getByRole('link', { name: /^Noter :/ })).toBeVisible();
  const log = await page.evaluate(() => localStorage.getItem('myrte.maquette.missions.v2'));
  expect(log).toContain('Préparation du compte');
  for (const typed of ['sam@example.org', 'Motdepasse123!', 'Prénom inventé'])
    expect(log).not.toContain(typed);
});

test('missions 2 à 8 : chaque action de la vraie application est reconnue', async ({ page }) => {
  test.slow();
  let sent = '';
  await page.route('**/__local-feedback', async (route) => {
    sent = route.request().postData() ?? '';
    await route.fulfill({ json: { ok: true } });
  });
  await startGuided(page);
  await panel(page)
    .getByRole('button', { name: /Mission 1/ })
    .click();
  await panel(page)
    .getByRole('button', { name: /Je n’y arrive pas/ })
    .click();
  await rate(page, '4');
  await expect(panel(page)).toContainText('Mission 2 sur 8');
  const frame = app(page);

  await frame.getByRole('link', { name: 'Adapter' }).click();
  await frame.getByRole('button', { name: /Activer le Plan B/ }).click();
  await succeed(page, 2);

  await goTo(frame, 'Aujourd’hui');
  await frame.getByRole('link', { name: /^Noter :/ }).click();
  await frame.getByRole('button', { name: /Fait comme prévu/ }).click();
  await succeed(page, 3);

  await goTo(frame, 'Cercle');
  await frame.getByText('Demander un encouragement', { exact: true }).click();
  await frame.getByRole('checkbox', { name: 'Prisca' }).check();
  await frame.getByRole('button', { name: 'Envoyer la demande' }).click();
  await succeed(page, 4);

  await goTo(frame, 'Bilan');
  await frame.getByText('Flux', { exact: true }).click();
  await frame.locator('.sk-node').filter({ hasText: 'Plan B' }).click();
  await succeed(page, 5);

  await goTo(frame, 'Cercle');
  await frame
    .getByRole('listitem')
    .filter({ hasText: 'a demandé un encouragement' })
    .getByRole('button', { name: /^Répondre à/ })
    .click();
  await frame.getByRole('button', { name: 'Courage', exact: true }).click();
  await succeed(page, 6);

  await goTo(frame, 'Profil');
  await frame.getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(page.getByText('Démo : invente une adresse')).toBeVisible();
  await signIn(page);
  await succeed(page, 7);

  await frame.getByRole('button', { name: 'Bug ou idée ?' }).click();
  await frame.getByRole('heading', { level: 1 }).click();
  await frame.getByText('Une idée', { exact: true }).click();
  await frame.getByLabel('Titre court').fill('Essai');
  await frame.getByLabel(/Qu’avez-vous remarqué/).fill('Un message de test');
  await frame.getByRole('button', { name: 'Voir l’aperçu' }).click();
  await frame.getByRole('button', { name: /^Envoyer/ }).click();
  await succeed(page, 8);
  expect(JSON.parse(sent)).toMatchObject({
    kind: 'feedback',
    record: { feedback_type: 'idea', title: 'Essai', description: 'Un message de test' },
  });
});
