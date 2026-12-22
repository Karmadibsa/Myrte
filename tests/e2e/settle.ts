import { expect, type Page } from '@playwright/test';

/**
 * Attend la fin des animations d'entrée (apparitions en fondu) avant une mesure de contraste :
 * un outil d'accessibilité qui lit l'écran pendant un fondu voit des couleurs à moitié transparentes.
 * Les animations pilotées par le défilement n'ont pas de fin et sont ignorées.
 *
 * On attend d'abord la fin des lectures : une page qui remplace son écran de chargement après
 * coup lance ses fondus plus tard, et la mesure tomberait au milieu.
 */
export async function settle(page: Page): Promise<void> {
  // Les écrans se chargent à la demande : attendre le titre, sinon on mesure une page encore vide.
  await page.getByRole('heading', { level: 1 }).first().waitFor();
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

/**
 * Attend que l'appli ait créé sa base locale. Un test qui l'ouvre avant elle en créerait une vide,
 * sans les tables attendues.
 */
export async function localDatabaseReady(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<boolean>((resolve) => {
            const request = indexedDB.open('myrte-local');
            // Base absente : annuler sa création, c'est à l'appli de la faire.
            request.onupgradeneeded = () => request.transaction?.abort();
            request.onerror = () => resolve(false);
            request.onsuccess = () => {
              const db = request.result;
              const names = db.objectStoreNames;
              const ready = names.contains('drafts') && names.contains('mutations');
              db.close();
              resolve(ready);
            };
          }),
      ),
    )
    .toBe(true);
}
