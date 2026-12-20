import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { settle } from './settle';

test('protected home redirects unauthenticated users to sign in', async ({ page }) => {
  await page.goto('/accueil');
  await expect(page).toHaveURL(/\/connexion$/);
  await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
});

test('public stable pages have no automatically detectable accessibility violations', async ({
  page,
}) => {
  for (const route of [
    '/connexion',
    '/bienvenue',
    '/inscription',
    '/mot-de-passe-oublie',
    '/nouveau-mot-de-passe',
    '/aide',
  ]) {
    await page.goto(route);
    await settle(page);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations, route).toEqual([]);
  }
});

test('sign-up and password recovery routes are reachable', async ({ page }) => {
  await page.goto('/inscription');
  await expect(page.getByRole('heading', { name: /Créer|Inscription/i })).toBeVisible();
  await page.goto('/mot-de-passe-oublie');
  await expect(page.getByRole('heading', { name: /mot de passe/i })).toBeVisible();
});
