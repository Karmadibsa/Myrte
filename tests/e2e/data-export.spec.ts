import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { localDatabaseReady } from './settle';

const password = process.env.MYRTE_E2E_PASSWORD;
const exportEmail = 'ptest04@myrte.local';
const ptest05UserId = '00000000-0000-4000-8000-000000000005';

async function login(page: Page) {
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(exportEmail);
  await page.getByLabel('Mot de passe').fill(password!);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).not.toHaveURL(/\/connexion$/);
}

function collectKeys(value: unknown, target = new Set<string>()) {
  if (Array.isArray(value)) {
    for (const item of value) collectKeys(item, target);
    return target;
  }

  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      target.add(key);
      collectKeys(child, target);
    }
  }

  return target;
}

test.describe('personal data export', () => {
  test.skip(!password, 'MYRTE_E2E_PASSWORD is required');

  test('does not misreport successful export when RPC returns null', async ({ page }) => {
    await login(page);
    await page.route(
      (url) => url.pathname.endsWith('/rpc/export_my_data'),
      (route) => route.fulfill({ status: 200, contentType: 'application/json', body: 'null' }),
    );
    await page.goto('/parametres/donnees');
    let downloads = 0;
    page.on('download', () => {
      downloads += 1;
    });
    await page.getByRole('button', { name: 'Télécharger mon export JSON' }).click();
    await expect(page.getByRole('alert')).toContainText('n’a pas été créé');
    expect(downloads).toBe(0);
  });

  test('downloads local drafts only for the current account, without sync secrets', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/parametres/donnees');
    // La base locale est créée par l'application : attendre ses magasins avant d'y écrire.
    await page.waitForFunction(async () => {
      const db = await new Promise<IDBDatabase | null>((resolve) => {
        const request = indexedDB.open('myrte-local');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => resolve(null);
      });
      if (!db) return false;
      const ready = ['drafts', 'mutations'].every((name) => db.objectStoreNames.contains(name));
      db.close();
      return ready;
    });

    await localDatabaseReady(page);
    await page.evaluate(async () => {
      let currentUserId: string | null = null;
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        const raw = key && localStorage.getItem(key);
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw);
          if (typeof parsed?.user?.id === 'string') {
            currentUserId = parsed.user.id;
            break;
          }
        } catch {
          // Ignore non-session entries.
        }
      }
      if (!currentUserId) throw new Error('missing_e2e_user');

      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const open = indexedDB.open('myrte-local');
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      });
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(['drafts', 'mutations'], 'readwrite');
        transaction.objectStore('drafts').put({
          id: 'synthetic-export-my-draft',
          userId: currentUserId,
          kind: 'onboarding',
          updatedAt: new Date().toISOString(),
          payload: { goalText: 'MY-OWN-TEST-GOAL' },
        });
        transaction.objectStore('drafts').put({
          id: 'synthetic-export-other-draft',
          userId: 'other-e2e-account',
          kind: 'onboarding',
          updatedAt: new Date().toISOString(),
          payload: { goalText: 'OTHER-ACCOUNT-SECRET' },
        });
        transaction.objectStore('mutations').put({
          id: 'synthetic-export-my-mutation',
          userId: currentUserId,
          kind: 'create_planned_session',
          payload: { intentionNote: 'MY-OWN-TEST-INTENTION' },
          status: 'failed',
          attemptCount: 2,
          claimToken: 'PRIVATE-CLAIM-TOKEN',
          lastError: 'SQL error?token=PRIVATE-SERVER-TOKEN',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          expiresAt: '2099-10-15T10:00:00.000Z',
        });
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
      db.close();
    });

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Télécharger mes saisies locales' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(
      /^myrte-brouillons-locaux-\d{4}-\d{2}-\d{2}\.json$/,
    );
    const downloadPath = await download.path();
    if (!downloadPath) throw new Error('local_export_path_missing');
    const payload = JSON.parse(await readFile(downloadPath, 'utf8'));
    expect(payload.export_version).toBe('myrte-local-data-v1');
    expect(payload.server_sync).toBe('not_confirmed');
    const json = JSON.stringify(payload);
    expect(json).toContain('MY-OWN-TEST-GOAL');
    expect(json).toContain('MY-OWN-TEST-INTENTION');
    for (const forbidden of [
      'OTHER-ACCOUNT-SECRET',
      'PRIVATE-CLAIM-TOKEN',
      'PRIVATE-SERVER-TOKEN',
    ]) {
      expect(json).not.toContain(forbidden);
    }
  });

  test('downloads the minimized v5 export without peer UUIDs or technical secrets', async ({
    page,
  }) => {
    await login(page);
    await page.goto('/parametres/donnees');
    await expect(page.getByRole('heading', { name: 'Mes données' })).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Télécharger mon export JSON' }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/^myrte-mes-donnees-\d{4}-\d{2}-\d{2}\.json$/);
    await expect(
      page
        .getByRole('status')
        .filter({ hasText: 'Export du compte généré dans votre navigateur.' }),
    ).toBeVisible();

    const path = await download.path();
    if (!path) throw new Error('e2e_export_download_path_missing');

    const payload = JSON.parse(await readFile(path, 'utf8')) as Record<string, unknown>;

    expect(payload.export_version).toBe('myrte-user-export-v5');
    expect(payload.friendships).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          peer_display_name: 'Inès Test',
          peer_social_handle: 'ptest05',
        }),
      ]),
    );

    const keys = collectKeys(payload);
    for (const forbiddenKey of [
      'requester_user_id',
      'addressee_user_id',
      'sender_user_id',
      'recipient_user_id',
      'viewer_user_id',
      'source_user_id',
      'client_request_id',
      'result_client_request_id',
      'result_request_fingerprint',
      'endpoint',
      'p256dh',
      'auth_key',
      'service_role',
    ]) {
      expect(keys.has(forbiddenKey), forbiddenKey).toBe(false);
    }

    expect(Object.prototype.hasOwnProperty.call(payload, 'push_subscriptions')).toBe(false);
    expect(JSON.stringify(payload)).not.toContain(ptest05UserId);
  });
});
