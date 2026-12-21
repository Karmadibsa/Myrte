import { expect, test, type Page } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const marker = 'SYNTHETIC_WEEKLY_REVIEW_UNCERTAIN';

async function readDraft(page: Page) {
  await localDatabaseReady(page);
  return page.evaluate(async (note) => {
    const opened = indexedDB.open('myrte-local');
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      opened.onsuccess = () => resolve(opened.result);
      opened.onerror = () => reject(opened.error);
    });
    try {
      return await new Promise<{
        id: string;
        payload: { weekStart: string; clientRequestId: string; potentiallySent?: boolean };
      } | null>((resolve, reject) => {
        const tx = db.transaction('drafts', 'readonly');
        const query = tx.objectStore('drafts').getAll();
        query.onsuccess = () =>
          resolve(
            query.result.find(
              (row) => row.kind === 'weekly_review' && row.payload?.reflection === note,
            ) ?? null,
          );
        query.onerror = () => reject(query.error);
      });
    } finally {
      db.close();
    }
  }, marker);
}

test.describe('weekly review write-ahead recovery', () => {
  test.skip(!email || !password, 'Synthetic local E2E credentials required');

  test.afterEach(async ({ page }) => {
    if (page.isClosed()) return;
    await page
      .evaluate(async (note) => {
        const opened = indexedDB.open('myrte-local');
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          opened.onsuccess = () => resolve(opened.result);
          opened.onerror = () => reject(opened.error);
        });
        try {
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction('drafts', 'readwrite');
            const store = tx.objectStore('drafts');
            const query = store.getAll();
            query.onsuccess = () => {
              for (const row of query.result) {
                if (row.kind === 'weekly_review' && row.payload?.reflection === note) {
                  store.delete(row.id);
                }
              }
            };
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          });
        } finally {
          db.close();
        }
      }, marker)
      .catch(() => {});
  });

  test('restores an uncertain server response without a duplicate RPC', async ({ page }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({ onboarding_completed_at: '2026-10-16T09:00:00.000Z' }),
        }),
    );
    let calls = 0;
    let receiptReads = 0;
    let originalRequestId: string | null = null;
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/weekly_reviews'),
      (route) => {
        const query = new URL(route.request().url()).searchParams;
        if (query.has('last_client_request_id')) {
          receiptReads += 1;
          expect(query.get('last_client_request_id')).toBe('eq.' + originalRequestId);
          expect(query.get('week_start')?.startsWith('eq.')).toBe(true);
          return route.fulfill({
            status: 200,
            contentType: 'application/vnd.pgrst.object+json',
            body: 'null',
          });
        }
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      },
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/submit_weekly_review'),
      (route) => {
        calls += 1;
        const body = route.request().postDataJSON() as { p_client_request_id: string };
        originalRequestId = body.p_client_request_id;
        return route.abort('failed');
      },
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/suivi/bilans');

    await expect(
      page.getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?'),
    ).toBeEnabled();
    await page.getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?').fill(marker);
    await page.getByLabel('Je ne sais pas encore').check();
    await page.getByRole('button', { name: 'Enregistrer le bilan' }).click();

    await expect(
      page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }),
    ).toBeVisible();
    const original = await readDraft(page);
    expect(original?.payload.potentiallySent).toBe(true);
    expect(original?.payload.clientRequestId).toBeTruthy();
    expect(calls).toBe(1);

    await page.reload();
    await expect(
      page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Enregistrer le bilan|Mettre à jour le bilan/ }),
    ).toBeDisabled();
    await expect(
      page.getByRole('button', { name: 'Effacer le brouillon du bilan' }),
    ).toBeDisabled();
    const recovered = await readDraft(page);
    expect(recovered?.payload.clientRequestId).toBe(original?.payload.clientRequestId);
    expect(recovered?.payload.potentiallySent).toBe(true);
    await page.getByRole('button', { name: 'Vérifier sur le serveur, sans nouvel envoi' }).click();
    await expect(page.getByText(/Le serveur ne confirme pas encore ce bilan/)).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }),
    ).toBeEnabled();
    expect(receiptReads).toBe(1);
    expect(calls).toBe(1);
  });
});
