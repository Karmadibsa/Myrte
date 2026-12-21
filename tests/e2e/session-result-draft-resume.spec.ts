import { expect, test, type Page } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const sessionId = '11111111-1111-4111-8111-111111111111';
const activityId = '22222222-2222-4222-8222-222222222222';
const firstVersion = '2026-10-15T10:00:00.000+00:00';
const secondVersion = '2026-10-15T11:00:00.000+00:00';

async function login(page: Page) {
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(email!);
  await page.getByLabel('Mot de passe').fill(password!);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).not.toHaveURL(/\/connexion$/);
}

async function readDraft(page: Page) {
  await localDatabaseReady(page);
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('myrte-local');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const result = await new Promise<{
      id: string;
      payload: {
        sessionId: string;
        clientRequestId: string;
        expectedUpdatedAt: string;
        actualDuration: string;
        reasonFreeText: string;
        changedDuration: boolean;
      };
    } | null>((resolve, reject) => {
      const tx = db.transaction('drafts', 'readonly');
      const request = tx.objectStore('drafts').getAll();
      request.onsuccess = () =>
        resolve(
          request.result.find(
            (item) =>
              item.kind === 'session_result' &&
              item.entityId === '11111111-1111-4111-8111-111111111111',
          ) ?? null,
        );
      request.onerror = () => reject(request.error);
    });
    db.close();
    return result;
  });
}

test.describe('recovering a per-session result draft', () => {
  test.skip(!email || !password, 'Synthetic local E2E credentials required');

  test('restores the same result and id after reload and requires consent to discard it', async ({
    page,
  }) => {
    await login(page);

    await page.route(
      (url) =>
        url.pathname.endsWith('/rest/v1/sessions') &&
        url.searchParams.get('id') === 'eq.' + sessionId,
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({
            id: sessionId,
            user_id: '00000000-0000-4000-8000-000000000001',
            updated_at: firstVersion,
            origin: 'planned',
            result_status: null,
            planned_date: '2026-10-15',
            planned_time: '08:00:00',
            activity_type_id: activityId,
          }),
        }),
    );

    await page.goto('/seances/' + sessionId);
    await expect(
      page.getByRole('heading', { name: 'Comment s’est passée votre séance ?' }),
    ).toBeVisible();
    await page.getByLabel('Réalisée avec adaptation').check();
    await page.getByLabel('Durée', { exact: true }).check();
    await page.getByLabel('Durée réelle (min)').fill('27');
    await page.getByText('Mon brouillon', { exact: true }).click();
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(
      page.getByText('Brouillon de résultat enregistré sur cet appareil.'),
    ).toBeVisible();

    const before = await readDraft(page);
    expect(before?.payload.actualDuration).toBe('27');
    expect(before?.payload.changedDuration).toBe(true);
    expect(before?.payload.expectedUpdatedAt).toBe(firstVersion);

    await page.reload();
    await expect(page.getByText('Brouillon de résultat récupéré sur cet appareil.')).toBeVisible();
    await expect(page.getByLabel('Réalisée avec adaptation')).toBeChecked();
    await expect(page.getByLabel('Durée', { exact: true })).toBeChecked();
    await expect(page.getByLabel('Durée réelle (min)')).toHaveValue('27');
    expect((await readDraft(page))?.payload.clientRequestId).toBe(before?.payload.clientRequestId);

    await page.getByText('Mon brouillon', { exact: true }).click();
    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toContain('Effacer le brouillon');
      await dialog.dismiss();
    });
    await page.getByRole('button', { name: 'Effacer le brouillon de résultat' }).click();
    expect(await readDraft(page)).not.toBeNull();

    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Effacer le brouillon de résultat' }).click();
    await expect(page.getByLabel('Réalisée avec adaptation')).not.toBeChecked();
    await expect.poll(() => readDraft(page)).toBeNull();
  });

  test('keeps local text without sending it if server updated_at changed', async ({ page }) => {
    await login(page);
    let version = firstVersion;
    let writes = 0;
    await page.route(
      (url) =>
        url.pathname.endsWith('/rest/v1/sessions') &&
        url.searchParams.get('id') === 'eq.' + sessionId,
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({
            id: sessionId,
            user_id: '00000000-0000-4000-8000-000000000001',
            updated_at: version,
            origin: 'planned',
            result_status: null,
            planned_date: '2026-10-15',
            planned_time: '08:00:00',
            activity_type_id: activityId,
          }),
        }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/record_session_result_idempotent'),
      (route) => {
        writes += 1;
        return route.abort('failed');
      },
    );

    await page.goto('/seances/' + sessionId);
    await page.getByLabel('Réalisée avec adaptation').check();
    await page.getByLabel('Durée', { exact: true }).check();
    await page.getByLabel('Durée réelle (min)').fill('36');
    await page.getByText('Mon brouillon', { exact: true }).click();
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(
      page.getByText('Brouillon de résultat enregistré sur cet appareil.'),
    ).toBeVisible();
    version = secondVersion;
    await page.reload();

    await expect(page.getByRole('alert')).toContainText('modifiée sur le serveur');
    await expect(page.getByLabel('Durée réelle (min)')).toHaveValue('36');
    await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeDisabled();
    expect(writes).toBe(0);
    expect((await readDraft(page))?.payload.expectedUpdatedAt).toBe(firstVersion);

    await page.getByText('Mon brouillon', { exact: true }).click();
    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Effacer le brouillon de résultat' }).click();
    await expect.poll(() => readDraft(page)).toBeNull();
  });
  test('an existing offline result is detected after reload and cannot be submitted twice', async ({
    page,
  }) => {
    await login(page);
    await page.route(
      (url) =>
        url.pathname.endsWith('/rest/v1/sessions') &&
        url.searchParams.get('id') === 'eq.' + sessionId,
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({
            id: sessionId,
            user_id: '00000000-0000-4000-8000-000000000001',
            updated_at: firstVersion,
            origin: 'planned',
            result_status: null,
            planned_date: '2026-10-15',
            planned_time: '08:00:00',
            activity_type_id: activityId,
          }),
        }),
    );
    let writes = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/record_session_result_idempotent'),
      (route) => {
        writes += 1;
        return route.abort('failed');
      },
    );

    await page.goto('/seances/' + sessionId);
    await expect(page.getByRole('button', { name: 'Fait comme prévu' })).toBeEnabled();
    await page.waitForFunction(async () => {
      const db = await new Promise<IDBDatabase | null>((resolve) => {
        const request = indexedDB.open('myrte-local');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => resolve(null);
      });
      if (!db) return false;
      const ready = db.objectStoreNames.contains('mutations');
      db.close();
      return ready;
    });
    await localDatabaseReady(page);
    await page.evaluate(async (target) => {
      let userId: string | null = null;
      for (let i = 0; i < localStorage.length; i += 1) {
        const raw = localStorage.getItem(localStorage.key(i) ?? '');
        try {
          const id = JSON.parse(raw ?? 'null')?.user?.id;
          if (typeof id === 'string') {
            userId = id;
            break;
          }
        } catch {
          /* non-session key */
        }
      }
      if (!userId) throw new Error('missing_synthetic_session');
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open('myrte-local');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('mutations', 'readwrite');
        tx.objectStore('mutations').put({
          id: 'synthetic-session-result-reload',
          userId,
          kind: 'record_session_result',
          status: 'pending',
          payload: { sessionId: target, clientRequestId: '33333333-3333-4333-8333-333333333333' },
          attemptCount: 0,
          lastError: undefined,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    }, sessionId);

    try {
      await page.reload();
      // Selon que la synchronisation automatique a déjà examiné la saisie ou non, le
      // message est « déjà en attente » ou « existe déjà… demande votre attention » :
      // dans les deux cas le formulaire est bloqué.
      await expect(
        page.getByText(
          /Enregistré sur cet appareil — synchronisation en attente|Un résultat de cette séance est déjà en attente de synchronisation|Un résultat existe déjà sur cet appareil/,
        ),
      ).toBeVisible();
      // Le formulaire bloqué n'offre plus de bouton d'envoi : aucun doublon possible.
      await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toHaveCount(0);
      expect(writes).toBe(0);
    } finally {
      await localDatabaseReady(page);
      await page.evaluate(async () => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('myrte-local');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction('mutations', 'readwrite');
          tx.objectStore('mutations').delete('synthetic-session-result-reload');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        db.close();
      });
    }
  });
});
