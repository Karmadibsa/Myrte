import { expect, test, type Page } from '@playwright/test';
import { localDatabaseReady } from './settle';
import { openDraftTools } from './draft-tools';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const activityId = 'e3333333-3333-4333-8333-333333333333';
const testDrafts = new WeakMap<Page, string>();

async function signIn(page: Page) {
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(email!);
  await page.getByLabel('Mot de passe').fill(password!);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).not.toHaveURL(/\/connexion$/);
}

async function readDraft(page: Page) {
  await localDatabaseReady(page);
  return page.evaluate(async () => {
    const request = indexedDB.open('myrte-local');
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<{
        id: string;
        payload: { clientRequestId: string; duration: string; potentiallySent?: boolean };
      } | null>((resolve, reject) => {
        const tx = db.transaction('drafts', 'readonly');
        const query = tx.objectStore('drafts').getAll();
        query.onsuccess = () =>
          resolve(
            query.result.find(
              (row) => row.kind === 'spontaneous_session' && row.payload?.duration === '31',
            ) ?? null,
          );
        query.onerror = () => reject(query.error);
      });
    } finally {
      db.close();
    }
  });
}

test.describe('spontaneous dispatch write-ahead safety', () => {
  test.skip(!email || !password, 'Synthetic E2E credentials required');

  test.beforeEach(async ({ page }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/profiles'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({ onboarding_completed_at: '2026-10-16T09:00:00Z' }),
        }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/activity_types'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            { id: activityId, label: 'Marche synthétique', is_system: true, owner_user_id: null },
          ]),
        }),
    );
  });

  test.afterEach(async ({ page }) => {
    const requestId = testDrafts.get(page);
    if (page.isClosed() || !requestId) return;
    // Only the synthetic test draft, never a blanket IndexedDB purge.
    await page
      .evaluate(async (expectedId) => {
        const req = indexedDB.open('myrte-local');
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        try {
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction('drafts', 'readwrite');
            const rows = tx.objectStore('drafts');
            const query = rows.getAll();
            query.onsuccess = () => {
              for (const row of query.result) {
                if (
                  row.kind === 'spontaneous_session' &&
                  row.payload?.clientRequestId === expectedId
                )
                  rows.delete(row.id);
              }
            };
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          });
        } finally {
          db.close();
        }
      }, requestId)
      .catch(() => {});
  });

  test('never automatically creates twice after a network response is lost', async ({ page }) => {
    let calls = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_spontaneous_session_idempotent'),
      (route) => {
        calls += 1;
        return route.abort('failed');
      },
    );
    await signIn(page);
    await page.goto('/seances/spontanee');
    await expect(page.getByRole('combobox', { name: /^Activité/ })).toBeEnabled();
    await page.getByLabel('Durée réelle (min)').fill('31');
    await openDraftTools(page);
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    const initial = await readDraft(page);
    expect(initial?.payload.clientRequestId).toBeTruthy();
    testDrafts.set(page, initial!.payload.clientRequestId);
    await page.getByRole('button', { name: 'Enregistrer l’activité' }).click();
    await expect(
      page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Effacer le brouillon d’activité' }),
    ).toBeDisabled();
    await expect(page.getByLabel('Durée réelle (min)')).toBeDisabled();
    const saved = await readDraft(page);
    expect(saved?.payload.potentiallySent).toBe(true);
    expect(saved?.payload.clientRequestId).toBeTruthy();
    expect(calls).toBe(1);

    await page.reload();
    await expect(page.getByRole('button', { name: 'Enregistrer l’activité' })).toBeDisabled();
    await openDraftTools(page);
    await expect(
      page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Effacer le brouillon d’activité' }),
    ).toBeDisabled();
    await expect(page.getByLabel('Durée réelle (min)')).toBeDisabled();
    expect((await readDraft(page))?.payload.clientRequestId).toBe(saved?.payload.clientRequestId);
    expect((await readDraft(page))?.payload.potentiallySent).toBe(true);
    expect(calls).toBe(1);
  });

  test('clears write-ahead state only after a definite server rejection', async ({ page }) => {
    let calls = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_spontaneous_session_idempotent'),
      (route) => {
        calls += 1;
        return route.fulfill({
          status: 403,
          contentType: 'application/json',
          body: JSON.stringify({ code: '42501', message: 'synthetic_permission_denied' }),
        });
      },
    );
    await signIn(page);
    await page.goto('/seances/spontanee');
    await expect(page.getByRole('combobox', { name: /^Activité/ })).toBeEnabled();
    await page.getByLabel('Durée réelle (min)').fill('31');
    await openDraftTools(page);
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    const initial = await readDraft(page);
    expect(initial?.payload.clientRequestId).toBeTruthy();
    testDrafts.set(page, initial!.payload.clientRequestId);
    await page.getByRole('button', { name: 'Enregistrer l’activité' }).click();
    await expect(page.getByRole('button', { name: 'Enregistrer l’activité' })).toBeEnabled();
    expect((await readDraft(page))?.payload.potentiallySent).not.toBe(true);
    expect(calls).toBe(1);
  });
});
