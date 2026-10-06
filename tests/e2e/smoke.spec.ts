import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('protected home redirects unauthenticated users to sign in', async ({ page }) => {
  await page.goto('/accueil');
  await expect(page).toHaveURL(/\/connexion$/);
  await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
});

test('sign-in page has no automatically detectable accessibility violations', async ({ page }) => {
  await page.goto('/connexion');
  await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test('sign-up and password recovery routes are reachable', async ({ page }) => {
  await page.goto('/inscription');
  await expect(page.getByRole('heading', { name: /Créer|Inscription/i })).toBeVisible();
  await page.goto('/mot-de-passe-oublie');
  await expect(page.getByRole('heading', { name: /mot de passe/i })).toBeVisible();
});
