import { app, expect, goTo, openDemo, PHONE, test } from './helpers';

const TABS = ['Cercle', 'Objectifs', 'Bilan', 'Profil', 'Aujourd’hui'];

for (const [width, height] of [
  [360, 640],
  [390, 844],
  [1440, 900],
] as const) {
  test(`les cinq onglets s'ouvrent sans erreur ni débordement en ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const frame = await openDemo(page);
    for (const tab of TABS) {
      await goTo(frame, tab);
      await expect(frame.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(frame.getByRole('alert')).toHaveCount(0);
      const extra = await frame
        .locator('html')
        .evaluate((html) => html.scrollWidth - html.clientWidth);
      expect(extra, `${tab} : défilement horizontal`).toBeLessThanOrEqual(0);
    }
  });
}

test('chaque profil a ses données ; ordinateur et téléphone gardent le même écran', async ({
  page,
}) => {
  const frame = await openDemo(page);
  const profile = page.locator('.demobar').getByLabel('Profil');
  for (const [persona, name] of [
    ['prisca', 'Prisca'],
    ['stephane', 'Stéphane'],
    ['axel', 'Axel'],
  ] as const) {
    await profile.selectOption(persona);
    await goTo(frame, 'Profil');
    await expect(frame.locator('main')).toContainText(name);
  }
  await page.getByText('Téléphone', { exact: true }).click();
  await expect(frame.getByRole('heading', { level: 1, name: 'Profil' })).toBeVisible();
  expect(await frame.locator('html').evaluate((html) => html.clientWidth)).toBe(390);
});

test('le thème suit la barre de la maquette et les réglages de l’application', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  const frame = await openDemo(page);
  await expect(frame.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Passer en thème sombre' }).click();
  await expect(frame.locator('html')).toHaveAttribute('data-theme', 'dark');
  await goTo(frame, 'Profil');
  await frame.getByRole('link', { name: /Affichage/ }).click();
  await frame.getByText('Clair', { exact: true }).click();
  await expect(page.getByRole('button', { name: 'Passer en thème sombre' })).toBeVisible();
});

test('la barre ouvre un questionnaire de l’étude', async ({ page }) => {
  const frame = await openDemo(page);
  await page.getByLabel('Questionnaire').selectOption('J14');
  await expect(frame.locator('main')).toContainText('Point à deux semaines');
  await expect(frame.getByRole('alert')).toHaveCount(0);
});

test('remettre à zéro efface la démo, jamais les données de la vraie application', async ({
  page,
}) => {
  const frame = await openDemo(page);
  await page.evaluate(() => localStorage.setItem('myrte.web.theme', 'dark'));
  await frame.getByRole('link', { name: /^Noter :/ }).click();
  await frame.getByRole('button', { name: /Fait comme prévu/ }).click();
  await expect(frame.getByText('C’est enregistré.')).toBeVisible();
  await goTo(frame, 'Aujourd’hui');
  await expect(frame.getByRole('link', { name: 'Adapter' })).toBeVisible();
  await expect(frame.getByRole('link', { name: /^Noter :/ })).toHaveCount(0);

  await page.getByRole('button', { name: 'Remettre la démo à zéro' }).click();
  await expect(page.getByText('Démo remise à zéro')).toBeVisible();
  await expect(app(page).getByRole('link', { name: /^Noter :/ })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('myrte.web.theme'))).toBe('dark');
});

test.describe('téléphone', () => {
  test.use(PHONE);
  test('la version testeurs commence par une vraie inscription', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?v=public');
    await page
      .getByRole('button', { name: /^Tester Myrte/ })
      .first()
      .click();
    await expect(app(page).getByRole('button', { name: 'Suivant' })).toBeVisible();
    await expect(page.locator('.demobar')).toHaveCount(0);
  });

  test('la séance du jour ouvre « Comprendre » et « Coup de mou » sans quitter l’accueil', async ({
    page,
  }) => {
    const frame = await openDemo(page);
    const dialog = frame.getByRole('dialog');
    await frame.getByRole('button', { name: 'Comprendre' }).click();
    await expect(dialog).toContainText('Le repère');
    await dialog.getByRole('button', { name: 'Progressivité' }).click();
    await expect(dialog.getByRole('heading', { name: 'Progressivité' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(frame.getByRole('button', { name: 'Comprendre' })).toBeFocused();

    await frame.getByRole('button', { name: 'Coup de mou' }).click();
    await dialog.getByRole('button', { name: 'Prisca' }).click();
    await dialog.getByRole('button', { name: 'Envoyer la demande' }).click();
    await expect(dialog.getByRole('status')).toContainText('Demande envoyée à');
    await expect(dialog.getByRole('status')).not.toContainText('Prisca');
  });

  test('le bilan se partage en image, dans un fichier ou dans le fil', async ({ page }) => {
    const frame = await openDemo(page);
    await goTo(frame, 'Bilan');
    await frame.getByRole('button', { name: 'Partager' }).click();
    const dialog = frame.getByRole('dialog');
    await dialog.getByText('4 semaines', { exact: true }).click();
    await expect(dialog.getByRole('img', { name: /Quatre semaines/ })).toBeVisible();
    const download = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Télécharger' }).click();
    expect((await download).suggestedFilename()).toBe('myrte-quatre-semaines-story.png');
    await dialog.getByRole('button', { name: 'Publier dans le fil de mes amis' }).click();
    await expect(dialog.getByText('Publié dans le fil')).toBeVisible();
  });

  test('« J’ai fait plus » demande une mesure plus grande que prévu', async ({ page }) => {
    const frame = await openDemo(page);
    await frame.getByRole('link', { name: /^Noter :/ }).click();
    await frame.getByRole('radio', { name: /^J’ai fait plus/ }).click();
    await frame.getByLabel('Durée réelle (min)').fill('1');
    await frame.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(frame.getByRole('alert')).toContainText('plus grande');
    await frame.getByLabel('Durée réelle (min)').fill('300');
    await frame.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(frame.getByText('Réalisée, et plus que prévu')).toBeVisible();
  });

  test('« Repos choisi » ne demande ni raison ni ressenti, et se lit dans l’historique', async ({
    page,
  }) => {
    const frame = await openDemo(page);
    await frame.getByRole('link', { name: /^Noter :/ }).click();
    await frame.getByRole('radio', { name: /^Repos choisi/ }).click();
    await expect(frame.getByLabel(/Raison principale/)).toHaveCount(0);
    await expect(frame.getByLabel('Durée réelle (min)')).toHaveCount(0);
    await frame.getByRole('checkbox', { name: 'Fatigue' }).check();
    await frame.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(frame.getByText('Repos choisi').first()).toBeVisible();
    await expect(frame.getByText('Comment c’était ?')).toHaveCount(0);
  });
});
