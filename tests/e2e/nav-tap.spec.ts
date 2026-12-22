import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('navigation pendant une transition', () => {
  test.skip(!email || !password, 'Comptes fictifs locaux seulement');
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test('toucher un autre onglet pendant l’animation change bien d’écran', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe', { exact: true }).fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    const nav = page.getByRole('navigation', { name: 'Navigation principale' });
    // Écran déjà chargé une fois : la transition démarre aussitôt.
    await nav.getByRole('link', { name: 'Bilan' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Bilan' })).toBeVisible();
    await nav.getByRole('link', { name: 'Objectifs' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Objectifs' })).toBeVisible();
    await page.waitForFunction(
      () => document.elementFromPoint(20, 20) !== document.documentElement,
    );

    const box = (await nav.getByRole('link', { name: 'Cercle' }).boundingBox())!;
    await nav.getByRole('link', { name: 'Bilan' }).click();
    // Le navigateur ne vise plus que <html> : la transition est en cours.
    await page.waitForFunction(
      () => document.elementFromPoint(20, 20) === document.documentElement,
      undefined,
      { polling: 'raf' },
    );
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.getByRole('heading', { level: 1, name: 'Cercle' })).toBeVisible();
    await expect(page).toHaveURL(/\/cercle$/);
  });
});
