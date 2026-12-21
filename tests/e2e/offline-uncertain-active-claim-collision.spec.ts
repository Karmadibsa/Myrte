import { expect, test } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const activityId = 'a8888888-8888-4888-8888-888888888888';

test.describe('uncertain direct RPC must not rewrite an in-flight offline queue claim', () => {
  test.skip(!email || !password, 'Synthetic local E2E account required');

  test('a matching request UUID cannot change claim, revision or expiry', async ({ page }) => {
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
            {
              id: activityId,
              label: 'Marche synthétique',
              is_system: true,
              owner_user_id: null,
            },
          ]),
        }),
    );

    let remoteWrites = 0;
    let posted: Record<string, unknown> | null = null;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_spontaneous_session_idempotent'),
      (route) => {
        remoteWrites += 1;
        posted = route.request().postDataJSON() as Record<string, unknown>;
        return route.abort('failed');
      },
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/seances/spontanee');

    await page.getByLabel('Durée réelle (min)').fill('25');
    await page.getByRole('button', { name: 'Enregistrer l’activité' }).click();
    const rescue = page.getByRole('button', {
      name: 'Conserver cette tentative sur cet appareil',
    });
    await expect(rescue).toBeVisible();
    expect(remoteWrites).toBe(1);
    expect(posted).not.toBeNull();

    const rpc = posted!;
    const requestId = rpc.p_client_request_id as string;
    const queueId = 'create_spontaneous_session:' + requestId;
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

    await localDatabaseReady(page);
    await page.evaluate(
      async ({ id, posted: body, expiresAt: expiry }) => {
        let owner: string | null = null;
        for (let i = 0; i < localStorage.length; i += 1) {
          try {
            const entry = JSON.parse(localStorage.getItem(localStorage.key(i) ?? '') ?? 'null');
            if (typeof entry?.user?.id === 'string') {
              owner = entry.user.id;
              break;
            }
          } catch {
            /* unrelated storage */
          }
        }
        if (!owner) throw new Error('synthetic_session_required');
        const payload = {
          activityTypeId: body.p_activity_type_id,
          clientRequestId: body.p_client_request_id,
          actualStartedAt: body.p_actual_started_at,
          ...(body.p_actual_duration_minutes === null
            ? {}
            : { actualDurationMinutes: body.p_actual_duration_minutes }),
          ...(body.p_actual_distance_meters === null
            ? {}
            : { actualDistanceMeters: body.p_actual_distance_meters }),
          ...(body.p_feeling_score === null ? {} : { feelingScore: body.p_feeling_score }),
        };

        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('myrte-local');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        try {
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction('mutations', 'readwrite');
            tx.objectStore('mutations').put({
              id,
              userId: owner,
              kind: 'create_spontaneous_session',
              payload,
              status: 'syncing',
              attemptCount: 1,
              dispatchAttempted: true,
              uncertainServerOutcome: false,
              claimToken: 'synthetic-claim-held-by-another-tab',
              actionRevision: 'synthetic-claim-revision',
              lastError: undefined,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              expiresAt: expiry,
            });
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
          });
        } finally {
          db.close();
        }
      },
      { id: queueId, posted: rpc, expiresAt },
    );

    try {
      await rescue.click();
      await expect(
        page.getByText(/Une tentative portant cet identifiant existe déjà/),
      ).toBeVisible();
      await expect(rescue).toBeVisible();

      await localDatabaseReady(page);
      const observed = await page.evaluate(async (id) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('myrte-local');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        try {
          return await new Promise<Record<string, unknown>>((resolve, reject) => {
            const req = db.transaction('mutations', 'readonly').objectStore('mutations').get(id);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
          });
        } finally {
          db.close();
        }
      }, queueId);

      expect(observed).toMatchObject({
        status: 'syncing',
        attemptCount: 1,
        dispatchAttempted: true,
        uncertainServerOutcome: false,
        claimToken: 'synthetic-claim-held-by-another-tab',
        actionRevision: 'synthetic-claim-revision',
        expiresAt,
      });
      expect((observed.payload as { clientRequestId: string }).clientRequestId).toBe(requestId);
      expect(remoteWrites).toBe(1);
    } finally {
      // Only this synthetic test row may be removed by the test.
      await localDatabaseReady(page);
      await page.evaluate(async (id) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('myrte-local');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        try {
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction('mutations', 'readwrite');
            tx.objectStore('mutations').delete(id);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          });
        } finally {
          db.close();
        }
      }, queueId);
    }
  });
});
