import { expect, test as base, type FrameLocator, type Page } from '@playwright/test';

/** Chaque test échoue si une page plante ou si une requête sort de la maquette. */
export const test = base.extend<{ sansFuite: void }>({
  sansFuite: [
    async ({ context, baseURL }, use) => {
      const errors: string[] = [];
      const outside: string[] = [];
      const origin = new URL(baseURL!).origin;
      context.on('weberror', (error) => errors.push(error.error().message));
      context.on('request', (request) => {
        const url = new URL(request.url());
        if (url.protocol.startsWith('http') && url.origin !== origin) outside.push(url.href);
      });
      // Application installée : sinon un vrai téléphone voit d'abord l'écran d'installation.
      await context.addInitScript(() => {
        Object.defineProperty(navigator, 'standalone', { get: () => true, configurable: true });
      });
      await use();
      expect(errors, 'erreurs dans la page').toEqual([]);
      expect(outside, 'requêtes hors de la maquette').toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

export const app = (page: Page): FrameLocator => page.frameLocator('iframe[name^="myrte-demo:"]');

export async function openDemo(page: Page): Promise<FrameLocator> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/demo');
  await page.getByRole('button', { name: 'Explorer la démo' }).first().click();
  await expect(app(page).getByRole('heading', { level: 1, name: 'Aujourd’hui' })).toBeVisible();
  return app(page);
}

export async function goTo(frame: FrameLocator, tab: string): Promise<void> {
  await frame.getByRole('navigation').getByRole('link', { name: tab, exact: true }).last().click();
}
