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

async function insertSyntheticLocalRow(page: Page, kind: 'draft' | 'conflict') {
  await localDatabaseReady(page);
  await page.evaluate(
    async ({ kind }) => {
      let userId: string | null = null;
      for (let i = 0; i < localStorage.length; i += 1) {
        const text = localStorage.getItem(localStorage.key(i) ?? '');
        if (!text) continue;
        try {
          const id = JSON.parse(text)?.user?.id;
          if (typeof id === 'string') {
            userId = id;
            break;
          }
        } catch {
          /* Not a Supabase session. */
        }
      }
      if (!userId) throw new Error('synthetic_local_risk_test_requires_session');

      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('myrte-local');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });

      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(kind === 'draft' ? 'drafts' : 'mutations', 'readwrite');
        if (kind === 'draft') {
          tx.objectStore('drafts').put({
            id: 'synthetic-signout-warning',
            userId,
            kind: 'planned_session',
            payload: { privateNote: 'SYNTHETIC-NOTE-PRIVATE' },
            updatedAt: new Date().toISOString(),
          });
        } else {
          tx.objectStore('mutations').put({
            id: 'synthetic-expiry-warning',
            userId,
            kind: 'submit_weekly_review',
            payload: { synthetic: true },
            status: 'conflict',
            attemptCount: 1,
            lastError: 'conflict',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          });
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
      db.close();
    },
    { kind },
  );
}

test.describe('preventing silent local data loss', () => {
  test.skip(!email || !password, 'Local synthetic E2E credentials required');

  test('sign-out offers an explicit cancellation while an unsaved local draft exists', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/semaine');
    await insertSyntheticLocalRow(page, 'draft');

    await page.goto('/reglages');
    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toContain('1 brouillon(s)');
      expect(dialog.message()).toContain('les effacera');
      await dialog.dismiss();
    });
    await page.getByRole('button', { name: 'Se déconnecter' }).click();
    await expect(page.getByRole('status')).toContainText('Déconnexion annulée');
    await expect(page).toHaveURL(/\/reglages$/);

    // Explicit consent to the existing purge behavior after an opportunity
    // to export through /parametres/donnees.
    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toContain('télécharger');
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Se déconnecter' }).click();
    await expect(page).toHaveURL(/\/connexion$/);
  });

  test('an expiring conflicted mutation raises a warning without a reload', async ({ page }) => {
    await login(page);
    await page.goto('/semaine');
    await insertSyntheticLocalRow(page, 'conflict');

    // The queue notifies subscribers without putting any private payload in
    // the browser event.
    await page.evaluate(() => window.dispatchEvent(new Event('myrte:offline-queue-changed')));

    const status = page.getByRole('complementary', { name: 'État de synchronisation' });
    await expect(status.getByText(/expiration dans les 24 heures/)).toBeVisible();
    await expect(
      status.getByRole('link', { name: 'Télécharger une copie locale' }),
    ).toHaveAttribute('href', '/parametres/donnees');
    await expect(status.getByRole('button', { name: 'Réessayer' })).toHaveCount(0);

    // A destructive discard must require explicit consent and must not
    // silently delete a conflicting offline change on the first click.
    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toContain('Retirer définitivement');
      await dialog.dismiss();
    });
    await status.getByRole('button', { name: 'Retirer la saisie locale' }).click();
    await expect(status.getByText('Résultat de séance')).toHaveCount(0);
    await expect(status.getByText('Bilan hebdomadaire')).toBeVisible();

    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toContain('Une opération déjà reçue par le serveur');
      await dialog.accept();
    });
    await status.getByRole('button', { name: 'Retirer la saisie locale' }).click();
    await expect(status.getByRole('button', { name: 'Retirer la saisie locale' })).toHaveCount(0);
  });
});
