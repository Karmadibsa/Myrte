import { expect, test as setup } from '@playwright/test';
import { SESSION } from './outils';

/** Une seule connexion pour toute la série (compte fictif PTEST02, déjà inscrit, avec un historique). */
setup('connexion du compte fictif', async ({ page }) => {
  const password = process.env.MYRTE_E2E_PASSWORD;
  expect(password, 'MYRTE_E2E_PASSWORD est requis (voir .env.example)').toBeTruthy();
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill('ptest02@myrte.local');
  await page.getByLabel('Mot de passe').fill(password!);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/accueil$/);
  await page.context().storageState({ path: SESSION });
});
