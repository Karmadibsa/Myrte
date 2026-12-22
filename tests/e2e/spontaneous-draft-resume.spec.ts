import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';
import { openDraftTools } from './draft-tools';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('resumable spontaneous activity', () => {
  test.skip(!email || !password, 'Only local synthetic E2E accounts are supported');

  test('keeps an unfinished activity when discard is declined', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    await page.goto('/seances/spontanee');
    await expect(page.getByRole('combobox', { name: /^Activité/ })).toBeEnabled();
    await page.getByLabel('Durée réelle (min)').fill('27');
    await openDraftTools(page);
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(page.getByText('Brouillon d’activité enregistré sur cet appareil.')).toBeVisible();

    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toContain('Effacer le brouillon');
      await dialog.dismiss();
    });
    await page.getByRole('button', { name: 'Effacer le brouillon d’activité' }).click();
    await expect(page.getByLabel('Durée réelle (min)')).toHaveValue('27');

    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Effacer le brouillon d’activité' }).click();
    await expect(page.getByLabel('Durée réelle (min)')).toHaveValue('');
    await expect(page.getByText('Brouillon d’activité enregistré sur cet appareil.')).toHaveCount(
      0,
    );
  });

  test('restores unfinished values and removes their draft after local queue acceptance', async ({
    page,
    context,
  }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    await page.goto('/seances/spontanee');
    await expect(page.getByRole('combobox', { name: /^Activité/ })).toBeEnabled();

    await page.getByLabel('Durée réelle (min)').fill('29');
    await page.getByLabel('Distance réelle (km)').fill('6,4');
    await page.getByLabel('Ressenti après la séance (-5 à +5)').fill('3');
    // Force a durable save before an immediate page reload.
    await openDraftTools(page);
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(page.getByText('Brouillon d’activité enregistré sur cet appareil.')).toBeVisible();

    const readDraft = () =>
      page.evaluate(async () => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('myrte-local');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        const rows = await new Promise<
          Array<{
            id: string;
            kind: string;
            payload: {
              clientRequestId: string;
              duration: string;
              distance: string;
              feeling: string;
            };
          }>
        >((resolve, reject) => {
          const tx = db.transaction('drafts', 'readonly');
          const req = tx.objectStore('drafts').getAll();
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        db.close();
        return rows.find((item) => item.kind === 'spontaneous_session') ?? null;
      });

    const before = await readDraft();
    expect(before?.payload.duration).toBe('29');
    const originalRequestId = before!.payload.clientRequestId;

    await page.reload();
    await expect(
      page.getByText('Votre brouillon d’activité a été récupéré sur cet appareil.'),
    ).toBeVisible();
    await expect(page.getByLabel('Durée réelle (min)')).toHaveValue('29');
    await expect(page.getByLabel('Distance réelle (km)')).toHaveValue('6,4');
    await expect(page.getByLabel('Ressenti après la séance (-5 à +5)')).toHaveValue('3');
    expect((await readDraft())?.payload.clientRequestId).toBe(originalRequestId);

    await context.setOffline(true);
    try {
      await page.getByRole('button', { name: 'Enregistrer l’activité' }).click();
      await expect(page.getByText(/Activité conservée sur cet appareil/)).toBeVisible();
      await expect.poll(readDraft).toBeNull();

      // The input is now protected by the offline mutation, not duplicated
      // as a second loose draft. Remove only this synthetic test operation.
      await localDatabaseReady(page);
      await page.evaluate(async (requestId) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('myrte-local');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction('mutations', 'readwrite');
          tx.objectStore('mutations').delete('create_spontaneous_session:' + requestId);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        });
        db.close();
      }, originalRequestId);
    } finally {
      await context.setOffline(false);
    }
  });
});
