import { expect, test, type Page } from '@playwright/test';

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
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('myrte-local');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const result = await new Promise<{
      id: string; payload: {
        sessionId: string; clientRequestId: string; expectedUpdatedAt: string;
        actualDuration: string; reasonFreeText: string; changedDuration: boolean;
      };
    } | null>((resolve, reject) => {
      const tx = db.transaction('drafts', 'readonly');
      const request = tx.objectStore('drafts').getAll();
      request.onsuccess = () => resolve(request.result.find(
        (item) => item.kind === 'session_result' && item.entityId === '11111111-1111-4111-8111-111111111111',
      ) ?? null);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return result;
  });
}

test.describe('recovering a per-session result draft', () => {
  test.skip(!email || !password, 'Synthetic local E2E credentials required');

  test('restores the same result and id after reload and requires consent to discard it', async ({ page }) => {
    await login(page);

    await page.route((url) => url.pathname.endsWith('/rest/v1/sessions')
      && url.searchParams.get('id') === 'eq.' + sessionId, (route) =>
      route.fulfill({
        status: 200, contentType: 'application/vnd.pgrst.object+json',
        body: JSON.stringify({
          id: sessionId, updated_at: firstVersion, origin: 'planned',
          result_status: null, planned_date: '2026-10-15',
          planned_time: '08:00:00', activity_type_id: activityId,
        }),
      }));

    await page.goto('/seances/' + sessionId);
    await expect(page.getByRole('heading', { name: 'Comment s’est passée votre séance ?' })).toBeVisible();
    await page.getByLabel('Réalisée avec adaptation').check();
    await page.getByLabel('Durée', { exact: true }).check();
    await page.getByLabel('Durée réelle (min)').fill('27');
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(page.getByText('Brouillon de résultat enregistré sur cet appareil.')).toBeVisible();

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

    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toContain('Effacer le brouillon');
      await dialog.dismiss();
    });
    await page.getByRole('button', { name: 'Effacer le brouillon de résultat' }).click();
    expect(await readDraft(page)).not.toBeNull();

    page.once('dialog', async (dialog) => { await dialog.accept(); });
    await page.getByRole('button', { name: 'Effacer le brouillon de résultat' }).click();
    await expect(page.getByLabel('Réalisée comme prévu')).toBeChecked();
    await expect.poll(() => readDraft(page)).toBeNull();
  });

  test('keeps local text without sending it if server updated_at changed', async ({ page }) => {
    await login(page);
    let version = firstVersion;
    let writes = 0;
    await page.route((url) => url.pathname.endsWith('/rest/v1/sessions')
      && url.searchParams.get('id') === 'eq.' + sessionId, (route) =>
      route.fulfill({
        status: 200, contentType: 'application/vnd.pgrst.object+json',
        body: JSON.stringify({
          id: sessionId, updated_at: version, origin: 'planned',
          result_status: null, planned_date: '2026-10-15',
          planned_time: '08:00:00', activity_type_id: activityId,
        }),
      }));
    await page.route((url) => url.pathname.endsWith('/rpc/record_session_result_idempotent'), (route) => {
      writes += 1;
      return route.abort('failed');
    });

    await page.goto('/seances/' + sessionId);
    await page.getByLabel('Durée réelle (min)').fill('36');
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(page.getByText('Brouillon de résultat enregistré sur cet appareil.')).toBeVisible();
    version = secondVersion;
    await page.reload();

    await expect(page.getByRole('alert')).toContainText('modifiée sur le serveur');
    await expect(page.getByLabel('Durée réelle (min)')).toHaveValue('36');
    await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeDisabled();
    expect(writes).toBe(0);
    expect((await readDraft(page))?.payload.expectedUpdatedAt).toBe(firstVersion);

    page.once('dialog', async (dialog) => { await dialog.accept(); });
    await page.getByRole('button', { name: 'Effacer le brouillon de résultat' }).click();
    await expect.poll(() => readDraft(page)).toBeNull();
  });
});
