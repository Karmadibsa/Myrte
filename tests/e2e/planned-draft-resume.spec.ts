import { expect, test, type Page } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const marker = 'E2E — intention restaurée depuis IndexedDB';

async function readLocal(page: Page) {
  await localDatabaseReady(page);
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('myrte-local');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const data = await new Promise<{
      drafts: Array<{
        id: string;
        kind: string;
        payload: {
          clientRequestId: string;
          intentionNote: string;
          weekStart: string;
          precision: string;
        };
      }>;
      mutations: Array<{
        id: string;
        kind: string;
        payload: {
          clientRequestId: string;
          intentionNote?: string;
          planningPrecision: string;
        };
      }>;
    }>((resolve, reject) => {
      const tx = db.transaction(['drafts', 'mutations'], 'readonly');
      const drafts = tx.objectStore('drafts').getAll();
      const mutations = tx.objectStore('mutations').getAll();
      tx.oncomplete = () =>
        resolve({
          drafts: drafts.result.filter((item) => item.kind === 'planned_session'),
          mutations: mutations.result.filter((item) => item.kind === 'create_planned_session'),
        });
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    db.close();
    return data;
  });
}

async function cleanup(page: Page) {
  await localDatabaseReady(page);
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('myrte-local');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(['drafts', 'mutations'], 'readwrite');
      const drafts = tx.objectStore('drafts');
      const mutations = tx.objectStore('mutations');
      const draftsQuery = drafts.getAll();
      const mutationQuery = mutations.getAll();
      draftsQuery.onsuccess = () => {
        for (const item of draftsQuery.result)
          if (item.kind === 'planned_session') drafts.delete(item.id);
      };
      mutationQuery.onsuccess = () => {
        for (const item of mutationQuery.result) {
          if (
            item.kind === 'create_planned_session' &&
            item.payload?.intentionNote === 'E2E — intention restaurée depuis IndexedDB'
          ) {
            mutations.delete(item.id);
          }
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  });
}

test.describe('recovery of an unfinished weekly intention', () => {
  test.skip(!email || !password, 'Synthetic local E2E credentials required');

  test('does not delete a local draft when discard is cancelled', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    await page.goto('/semaine?mode=souple');
    await expect(page.getByRole('combobox', { name: /^Activité/ })).toBeEnabled();
    await cleanup(page);

    await page.getByLabel('Note d’intention').fill(marker);
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(page.getByText('Brouillon de séance enregistré sur cet appareil.')).toBeVisible();

    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toContain('Effacer le brouillon');
      await dialog.dismiss();
    });
    await page.getByRole('button', { name: 'Effacer le brouillon de séance' }).click();
    expect((await readLocal(page)).drafts).toHaveLength(1);

    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Effacer le brouillon de séance' }).click();
    await expect(page.getByLabel('Note d’intention')).toHaveValue('');
    expect((await readLocal(page)).drafts).toHaveLength(0);
  });

  test('restores the same form and request id after reload, then transfers it to the queue', async ({
    page,
    context,
  }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    await page.goto('/semaine?mode=souple');
    await expect(page.getByRole('heading', { name: 'Ma semaine' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: /^Activité/ })).toBeEnabled();

    await cleanup(page);
    await page.getByLabel('Précision').selectOption('week');
    await page.getByLabel('Durée prévue (min)').fill('35');
    await page.getByLabel('Note d’intention').fill(marker);
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(page.getByText('Brouillon de séance enregistré sur cet appareil.')).toBeVisible();

    const original = (await readLocal(page)).drafts[0];
    expect(original.payload.precision).toBe('week');
    expect(original.payload.intentionNote).toBe(marker);

    await page.reload();
    await expect(page.getByText('Brouillon de séance récupéré sur cet appareil.')).toBeVisible();
    await expect(page.getByLabel('Précision')).toHaveValue('week');
    await expect(page.getByLabel('Durée prévue (min)')).toHaveValue('35');
    await expect(page.getByLabel('Note d’intention')).toHaveValue(marker);
    expect((await readLocal(page)).drafts[0].payload.clientRequestId).toBe(
      original.payload.clientRequestId,
    );

    await context.setOffline(true);
    try {
      await page.getByRole('button', { name: 'Ajouter' }).click();
      await expect(page.getByText(/Séance conservée sur cet appareil/)).toBeVisible();
      const snapshot = await readLocal(page);
      expect(snapshot.drafts).toHaveLength(0);
      const saved = snapshot.mutations.filter((item) => item.payload.intentionNote === marker);
      expect(saved).toHaveLength(1);
      expect(saved[0].payload.clientRequestId).toBe(original.payload.clientRequestId);
      expect(saved[0].payload.planningPrecision).toBe('week');
    } finally {
      await cleanup(page);
      await context.setOffline(false);
    }
  });
});
