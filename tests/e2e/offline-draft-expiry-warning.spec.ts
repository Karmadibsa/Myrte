import { expect, test, type Page } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const fixtureId = 'synthetic-expiring-personal-draft-warning';

async function updateSyntheticDraft(page: Page, updatedAt: string | null) {
  await localDatabaseReady(page);
  await page.evaluate(
    async ({ id, timestamp }) => {
      let userId: string | null = null;
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (!key) continue;
        try {
          const row = JSON.parse(localStorage.getItem(key) ?? 'null');
          if (typeof row?.user?.id === 'string') {
            userId = row.user.id;
            break;
          }
        } catch {
          /* Not an Auth session. */
        }
      }
      if (!userId) throw new Error('synthetic_test_requires_authenticated_user');

      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('myrte-local');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction('drafts', 'readwrite');
          if (timestamp) {
            tx.objectStore('drafts').put({
              id,
              userId,
              kind: 'planned_session',
              updatedAt: timestamp,
              payload: { syntheticNote: 'E2E-PRIVATE-DRAFT-NOT-FOR-UI' },
            });
          } else {
            tx.objectStore('drafts').delete(id);
          }
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        });
      } finally {
        db.close();
      }
      window.dispatchEvent(new Event('myrte:offline-queue-changed'));
    },
    { id: fixtureId, timestamp: updatedAt },
  );
}

test.describe('warning before automatic expiration of personal local drafts', () => {
  test.skip(!email || !password, 'Synthetic local E2E account required');

  test('shows an imminent draft warning and removes it after successful edit', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/semaine');
    await expect(page.getByRole('heading', { name: /semaine/i }).first()).toBeVisible();

    let businessRpcCount = 0;
    await page.route(
      /\/rpc\/(create_planned_session|create_spontaneous_session_idempotent|record_session_result_idempotent|submit_weekly_review)$/,
      (route) => {
        businessRpcCount += 1;
        return route.abort();
      },
    );

    // Last save was six days and one hour ago: 23 hours of retention remain.
    const oldTime = new Date(Date.now() - (6 * 24 + 1) * 60 * 60 * 1000).toISOString();
    await updateSyntheticDraft(page, oldTime);
    const panel = page.getByRole('complementary', { name: 'État de synchronisation' });
    try {
      await expect(panel.getByText(/brouillon personnel arrive à expiration/)).toBeVisible();
      await expect(
        panel.getByRole('link', { name: 'Télécharger une copie locale' }),
      ).toHaveAttribute('href', '/parametres/donnees');
      await expect(panel.getByText('E2E-PRIVATE-DRAFT-NOT-FOR-UI')).toHaveCount(0);

      await updateSyntheticDraft(page, new Date().toISOString());
      await expect(panel.getByText(/brouillon personnel arrive à expiration/)).toHaveCount(0);
      expect(businessRpcCount).toBe(0);
    } finally {
      await updateSyntheticDraft(page, null);
    }
  });
});
