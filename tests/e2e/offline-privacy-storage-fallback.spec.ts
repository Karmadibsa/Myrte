import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('cross-tab privacy purge without BroadcastChannel', () => {
  test.skip(!email || !password, 'Synthetic local E2E account required');

  test('storage fallback suspends the other tab and clears a local draft', async ({
    page,
    context,
  }) => {
    // Must run BEFORE the application imports drafts.ts, otherwise its module
    // scope already captured a BroadcastChannel instance.
    await context.addInitScript(() => {
      Object.defineProperty(window, 'BroadcastChannel', {
        configurable: true,
        value: undefined,
      });
    });

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    const otherTab = await context.newPage();
    await otherTab.goto('/semaine');
    await expect(otherTab.getByRole('heading', { name: 'Ma semaine' })).toBeVisible();

    // Observe the application-level purge lifecycle, not merely the shared
    // IndexedDB rows being cleared by the tab initiating the sign-out.
    await otherTab.evaluate(() => {
      window.addEventListener('myrte:remote-privacy-purge', () => {
        sessionStorage.setItem('myrte:e2e-received-privacy-purge', '1');
      });
    });

    await localDatabaseReady(otherTab);
    await otherTab.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const open = indexedDB.open('myrte-local');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => resolve(open.result);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('drafts', 'readwrite');
        tx.objectStore('drafts').put({
          id: 'synthetic-storage-fallback-draft',
          userId: 'synthetic-local-only-owner',
          kind: 'planned_session',
          payload: { marker: 'SYNTHETIC-NOT-TO-BROADCAST' },
          updatedAt: new Date().toISOString(),
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
      db.close();
    });

    await page.goto('/reglages');
    await page.getByRole('button', { name: 'Se déconnecter' }).click();
    await expect(page).toHaveURL(/\/connexion$/);

    await expect
      .poll(() =>
        otherTab.evaluate(() => sessionStorage.getItem('myrte:e2e-received-privacy-purge')),
      )
      .toBe('1');

    const pulse = await page.evaluate(() => localStorage.getItem('myrte:local-purge-pulse-v1'));
    expect(pulse).toMatch(/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i);

    await expect
      .poll(() =>
        otherTab.evaluate(async () => {
          const db = await new Promise<IDBDatabase>((resolve, reject) => {
            const open = indexedDB.open('myrte-local');
            open.onerror = () => reject(open.error);
            open.onsuccess = () => resolve(open.result);
          });
          const found = await new Promise<unknown>((resolve, reject) => {
            const tx = db.transaction('drafts', 'readonly');
            const request = tx.objectStore('drafts').get('synthetic-storage-fallback-draft');
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
          db.close();
          return found === undefined;
        }),
      )
      .toBe(true);

    await expect(otherTab).toHaveURL(/\/connexion$/, { timeout: 15000 });
    await otherTab.close();
  });
});
