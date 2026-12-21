import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const sessionId = '11111111-1111-4111-8111-111111111111';
const activityId = '22222222-2222-4222-8222-222222222222';

test.describe('manual rescue of an unconfirmed result', () => {
  test.skip(!email || !password, 'Synthetic local E2E credentials required');

  test('keeps the exact result request and does not silently resubmit', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    // Mock the owned session so no real server fixture is modified.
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
            updated_at: '2026-10-15T12:00:00.000+00:00',
            origin: 'planned',
            result_status: null,
            planned_date: '2026-10-15',
            planned_time: '08:00:00',
            activity_type_id: activityId,
          }),
        }),
    );

    let sentRequestId: string | undefined;
    let sentCount = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/record_session_result_idempotent'),
      async (route) => {
        sentCount += 1;
        sentRequestId = (route.request().postDataJSON() as { p_client_request_id: string })
          .p_client_request_id;
        await route.abort('failed');
      },
    );

    await page.goto('/seances/' + sessionId);
    await expect(
      page.getByRole('heading', { name: 'Comment s’est passée votre séance ?' }),
    ).toBeVisible();
    await page.getByLabel('Réalisée avec adaptation').check();
    await page.getByLabel('Durée', { exact: true }).check();
    await page.getByLabel('Durée réelle (min)').fill('29');
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeDisabled();
    expect(sentCount).toBe(1);

    await page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }).click();
    await expect(page.getByText(/sa synchronisation demande votre attention/)).toBeVisible();

    await localDatabaseReady(page);
    const queued = await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open('myrte-local');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const rows = await new Promise<
        Array<{
          id: string;
          kind: string;
          status: string;
          payload: {
            sessionId: string;
            clientRequestId: string;
            actualDurationMinutes?: number;
          };
        }>
      >((resolve, reject) => {
        const tx = db.transaction('mutations', 'readonly');
        const req = tx.objectStore('mutations').getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      db.close();
      return rows.filter(
        (item) =>
          item.kind === 'record_session_result' &&
          item.payload.sessionId === '11111111-1111-4111-8111-111111111111',
      );
    });

    try {
      expect(queued).toHaveLength(1);
      expect(queued[0].payload.clientRequestId).toBe(sentRequestId);
      expect(queued[0].payload.actualDurationMinutes).toBe(29);
      expect(queued[0].status).toBe('failed');
      expect(queued[0]).toEqual(
        expect.objectContaining({
          lastError: 'rpc_unconfirmed',
          uncertainServerOutcome: true,
        }),
      );
      expect(sentCount).toBe(1);
    } finally {
      await localDatabaseReady(page);
      await page.evaluate(
        async (ids) => {
          const db = await new Promise<IDBDatabase>((resolve, reject) => {
            const req = indexedDB.open('myrte-local');
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
          });
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction('mutations', 'readwrite');
            for (const id of ids) tx.objectStore('mutations').delete(id);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
          });
          db.close();
        },
        queued.map((item) => item.id),
      );
    }
  });
});
