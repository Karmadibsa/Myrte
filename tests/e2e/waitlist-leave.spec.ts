import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { settle } from './settle';

const TOKEN = '3f2b8c1e-5a4d-4e6f-9b7a-0c1d2e3f4a5b';

test.describe('désinscription de la liste d’attente', () => {
  test('ne supprime qu’après un clic, nettoie l’adresse et confirme', async ({ page }) => {
    const bodies: unknown[] = [];
    await page.route(
      (url) => url.pathname.endsWith('/functions/v1/waitlist'),
      (route) => {
        bodies.push(route.request().postDataJSON());
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: '{"ok":true}',
        });
      },
    );
    await page.goto(`/liste-attente/quitter#token=${TOKEN}`);
    await expect(page.getByRole('heading', { name: 'Quitter la liste d’attente' })).toBeVisible();
    expect(page.url()).not.toContain('token');
    expect(bodies).toHaveLength(0);

    await settle(page);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);

    await page.getByRole('button', { name: 'Quitter la liste d’attente' }).click();
    await expect(page.getByRole('heading', { name: 'C’est fait' })).toBeVisible();
    expect(bodies).toEqual([{ action: 'leave', token: TOKEN }]);
  });

  test('un lien sans jeton valide n’appelle rien', async ({ page }) => {
    let called = false;
    await page.route(
      (url) => url.pathname.endsWith('/functions/v1/waitlist'),
      (route) => {
        called = true;
        return route.abort();
      },
    );
    await page.goto('/liste-attente/quitter#token=pas-un-jeton');
    await expect(page.getByRole('heading', { name: 'Ce lien ne fonctionne pas' })).toBeVisible();
    expect(called).toBe(false);
  });

  test('une panne se réessaie sans perdre le jeton', async ({ page }) => {
    let calls = 0;
    await page.route(
      (url) => url.pathname.endsWith('/functions/v1/waitlist'),
      (route) => {
        calls += 1;
        return calls === 1
          ? route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"x"}' })
          : route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
      },
    );
    await page.goto(`/liste-attente/quitter#token=${TOKEN}`);
    await page.getByRole('button', { name: 'Quitter la liste d’attente' }).click();
    await expect(page.getByRole('alert')).toContainText('Le service ne répond pas');
    await page.getByRole('button', { name: 'Réessayer' }).click();
    await expect(page.getByRole('heading', { name: 'C’est fait' })).toBeVisible();
  });
});
