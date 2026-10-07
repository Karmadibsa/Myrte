import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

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

  test('downloads the minimized v4 export without peer UUIDs or technical secrets', async ({ page }) => {
    await login(page);
    await page.goto('/parametres/donnees');
    await expect(page.getByRole('heading', { name: 'Mes données' })).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Télécharger mon export JSON' }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/^myrte-mes-donnees-\d{4}-\d{2}-\d{2}\.json$/);
    await expect(page.getByRole('status')).toContainText('Export JSON généré dans votre navigateur.');

    const path = await download.path();
    if (!path) throw new Error('e2e_export_download_path_missing');

    const payload = JSON.parse(await readFile(path, 'utf8')) as Record<string, unknown>;

    expect(payload.export_version).toBe('myrte-user-export-v4');
    expect(payload.friendships).toEqual(expect.arrayContaining([
      expect.objectContaining({
        peer_display_name: 'Inès Test',
        peer_social_handle: 'ptest05',
      }),
    ]));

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
