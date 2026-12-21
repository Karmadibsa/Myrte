import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('mixed BroadcastChannel capabilities across tabs', () => {
  test.skip(!email || !password, 'Synthetic local E2E account required');

  test('a sender with BroadcastChannel still reaches a receiver without it', async ({
    page,
    context,
  }) => {
    // The sender keeps BroadcastChannel. Only the receiver lacks it.
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    const receiver = await context.newPage();
    await receiver.addInitScript(() => {
      Object.defineProperty(window, 'BroadcastChannel', {
        configurable: true,
        value: undefined,
      });
    });
    await receiver.goto('/semaine');
    await expect(receiver.getByRole('heading', { name: 'Ma semaine' })).toBeVisible();

    await receiver.evaluate(() => {
      window.addEventListener('myrte:remote-privacy-purge', () => {
        const count = Number(sessionStorage.getItem('myrte:e2e-purge-events') || '0');
        sessionStorage.setItem('myrte:e2e-purge-events', String(count + 1));
      });
    });

    // The synthetic row must not be read or written by a server RPC.
    await localDatabaseReady(receiver);
    await receiver.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const open = indexedDB.open('myrte-local');
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('drafts', 'readwrite');
        tx.objectStore('drafts').put({
          id: 'synthetic-mixed-channel',
          userId: 'synthetic-local-only',
          kind: 'planned_session',
          payload: { marker: 'NO-PERSONAL-INFO-IN-SIGNAL' },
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

    // Without dual publication, this fails: the sender would announce only
    // via BroadcastChannel, which the receiving tab cannot hear.
    await expect
      .poll(() =>
        receiver.evaluate(() => Number(sessionStorage.getItem('myrte:e2e-purge-events') || '0')),
      )
      .toBeGreaterThan(0);

    await expect
      .poll(() =>
        receiver.evaluate(async () => {
          const db = await new Promise<IDBDatabase>((resolve, reject) => {
            const open = indexedDB.open('myrte-local');
            open.onsuccess = () => resolve(open.result);
            open.onerror = () => reject(open.error);
          });
          const value = await new Promise<unknown>((resolve, reject) => {
            const tx = db.transaction('drafts', 'readonly');
            const req = tx.objectStore('drafts').get('synthetic-mixed-channel');
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
          });
          db.close();
          return value === undefined;
        }),
      )
      .toBe(true);

    await expect(receiver).toHaveURL(/\/connexion$/, { timeout: 15000 });
    await receiver.close();
  });
});
