import AxeBuilder from '@axe-core/playwright';
import { devices, expect, test } from '@playwright/test';
import { settle } from './settle';

const iphone = devices['iPhone 14']!;
const pixel = devices['Pixel 7']!;

test.describe('installation sur téléphone', () => {
  test('iPhone : trois étapes dans Safari, sans formulaire de connexion', async ({ browser }) => {
    const context = await browser.newContext({
      userAgent: iphone.userAgent,
      viewport: iphone.viewport,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.goto('/connexion');
    await expect(page.getByRole('heading', { name: /Installez Myrte/ })).toBeVisible();
    await expect(
      page.getByRole('listitem').filter({ hasText: 'Sur l’écran d’accueil' }),
    ).toBeVisible();
    await expect(page.getByLabel('Mot de passe')).toHaveCount(0);
    await settle(page);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await context.close();
  });

  test('Android : un seul bouton quand le navigateur sait installer, les étapes après un refus', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      userAgent: pixel.userAgent,
      viewport: pixel.viewport,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.goto('/connexion');
    await expect(page.getByRole('heading', { name: /Installez Myrte/ })).toBeVisible();
    await page.evaluate(() => {
      const event = Object.assign(new Event('beforeinstallprompt'), {
        prompt: () => Promise.resolve(),
        userChoice: Promise.resolve({ outcome: 'dismissed' }),
      });
      window.dispatchEvent(event);
    });
    await page.getByRole('button', { name: 'Installer Myrte' }).click();
    await expect(page.getByRole('listitem').filter({ hasText: 'Dans Chrome' })).toBeVisible();
    await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
    await expect(page.getByRole('status').filter({ hasText: 'Myrte est installée' })).toBeVisible();
    await context.close();
  });
});
