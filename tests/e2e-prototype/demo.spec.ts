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
});
