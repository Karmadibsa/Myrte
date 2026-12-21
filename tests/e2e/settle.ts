import type { Page } from '@playwright/test';

/**
 * Attend la fin des animations d'entrée (apparitions en fondu) avant une mesure de contraste :
 * un outil d'accessibilité qui lit l'écran pendant un fondu voit des couleurs à moitié transparentes.
 * Les animations pilotées par le défilement n'ont pas de fin et sont ignorées.
 *
 * On attend d'abord la fin des lectures : une page qui remplace son écran de chargement après
 * coup lance ses fondus plus tard, et la mesure tomberait au milieu.
 */
export async function settle(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle');
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.timeline === document.timeline)
        .map((animation) => animation.finished.catch(() => undefined)),
    ),
  );
}
