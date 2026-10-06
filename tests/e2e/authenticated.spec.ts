import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('authenticated product shell', () => {
  test.skip(!email || !password, 'MYRTE_E2E_EMAIL and MYRTE_E2E_PASSWORD are required');

  test.beforeEach(async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
  });

  for (const route of [
    ['/accueil', 'Accueil'],
    ['/semaine', 'Ma semaine'],
    ['/suivi/historique', 'Historique'],
    ['/suivi/bilans', 'Bilans'],
    ['/suivi/tendances', 'Tendances'],
    ['/cercle', 'Cercle'],
    ['/profil', 'Profil et repères'],
    ['/parametres/activites', 'Mes activités'],
    ['/parametres/confidentialite', 'Confidentialité'],
    ['/parametres/notifications', 'Notifications'],
    ['/parametres/donnees', 'Mes données'],
  ] as const) {
    test(`${route[0]} is reachable`, async ({ page }) => {
      await page.goto(route[0]);
      await expect(page.getByRole('heading', { name: route[1] })).toBeVisible();
    });
  }

  test('core authenticated pages have no automatic axe violations', async ({ page }) => {
    for (const route of ['/accueil', '/semaine', '/cercle', '/profil']) {
      await page.goto(route);
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations, route).toEqual([]);
    }
  });
});
