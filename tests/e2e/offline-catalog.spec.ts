import { expect, test, type Page } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

async function login(page: Page) {
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(email!);
  await page.getByLabel('Mot de passe').fill(password!);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).not.toHaveURL(/\/connexion$/);
}

async function cacheExists(page: Page) {
  await localDatabaseReady(page);
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('myrte-local');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const rows = await new Promise<Array<{ kind: string; payload: unknown[] }>>(
      (resolve, reject) => {
        const tx = db.transaction('drafts', 'readonly');
        const req = tx.objectStore('drafts').getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      },
    );
    db.close();
    return rows.some(
      (row) =>
        row.kind === 'activity_catalog' && Array.isArray(row.payload) && row.payload.length > 0,
    );
  });
}

async function cleanupQueuedKind(page: Page, kind: string) {
  await localDatabaseReady(page);
  await page.evaluate(async (requestedKind) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('myrte-local');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('mutations', 'readwrite');
      const store = tx.objectStore('mutations');
      const req = store.getAll();
      req.onsuccess = () => {
        for (const item of req.result) if (item.kind === requestedKind) store.delete(item.id);
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  }, kind);
}

test.describe('activity choices available after a connection failure', () => {
  test.skip(!email || !password, 'Synthetic local E2E credentials required');

  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('spontaneous entry remains available with cached choices', async ({ page, context }) => {
    await page.goto('/seances/spontanee');
    await expect(page.getByRole('combobox', { name: /^Activité/ })).toBeEnabled();
    await expect.poll(() => cacheExists(page)).toBe(true);

    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/activity_types'),
      (route) => route.abort('failed'),
    );
    await page.reload();
    await expect(page.getByRole('combobox', { name: /^Activité/ })).toBeEnabled();

    await page.getByLabel('Durée réelle (min)').fill('19');
    await context.setOffline(true);
    try {
      await page.getByRole('button', { name: 'Enregistrer l’activité' }).click();
      await expect(page.getByText(/Activité conservée sur cet appareil/)).toBeVisible();
      await cleanupQueuedKind(page, 'create_spontaneous_session');
    } finally {
      await context.setOffline(false);
    }
  });

  test('flexible planning also works when remote activity lookup fails', async ({
    page,
    context,
  }) => {
    await page.goto('/semaine?mode=souple');
    await expect(page.getByRole('combobox', { name: /^Activité/ })).toBeEnabled();
    await expect.poll(() => cacheExists(page)).toBe(true);

    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/activity_types'),
      (route) => route.abort('failed'),
    );
    await page.reload();
    await expect(page.getByRole('combobox', { name: /^Activité/ })).toBeEnabled();
    await page.getByLabel('Précision').selectOption('week');
    await page.getByLabel('Note d’intention').fill('E2E — intention sur catalogue local');

    await context.setOffline(true);
    try {
      await page.getByRole('button', { name: 'Ajouter' }).click();
      await expect(page.getByText(/Séance conservée sur cet appareil/)).toBeVisible();
      await cleanupQueuedKind(page, 'create_planned_session');
    } finally {
      await context.setOffline(false);
    }
  });
});
