import { expect, test, type Page } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const sessionId = '11111111-1111-4111-8111-111111111111';
const activityId = '22222222-2222-4222-8222-222222222222';
const firstVersion = '2026-10-15T10:00:00.000+00:00';
const newVersion = '2026-10-15T11:00:00.000+00:00';

async function login(page: Page) {
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(email!);
  await page.getByLabel('Mot de passe').fill(password!);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).not.toHaveURL(/\/connexion$/);
}

async function localDraft(page: Page) {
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
        expectedUpdatedAt: string;
        intentionNote: string;
        plannedDate: string;
        planningPrecision: string;
        secondaryReasonIds: number[];
        uncertainOperation?: 'update' | 'delete';
      };
    } | null>((resolve, reject) => {
      const tx = db.transaction('drafts', 'readonly');
      const request = tx.objectStore('drafts').getAll();
      request.onsuccess = () =>
        resolve(
          request.result.find(
            (row) =>
              row.kind === 'session_edit' &&
              row.entityId === '11111111-1111-4111-8111-111111111111',
          ) ?? null,
        );
      request.onerror = () => reject(request.error);
    });
    db.close();
    return result;
  });
}

/** « Mon brouillon » est replié : ses boutons n'apparaissent qu'une fois ouvert. */
async function openDraftTools(page: Page) {
  const tools = page.locator('details.ak-draft');
  if (!(await tools.evaluate((node) => (node as HTMLDetailsElement).open)))
    await tools.locator('summary').click();
}

test.describe('resuming a planned session edit safely', () => {
  test.skip(!email || !password, 'Synthetic local E2E credentials required');
  test.beforeEach(async ({ page }) => {
    // The mocked session uses synthetic IDs, so provide the corresponding
    // minimal activity catalog rather than relying on unrelated DB seeds.
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/activity_types'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([{ id: activityId, label: 'Marche synthétique' }]),
        }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/reason_catalog'),
      (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    );
  });

  test('restores unsubmitted edits and original server version after reload', async ({ page }) => {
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
            activity_type_id: activityId,
            planning_precision: 'date',
            planned_date: '2026-10-15',
            planned_time: null,
            planned_week_start: null,
            planned_duration_minutes: 40,
            planned_distance_meters: null,
            intention_note: 'Intention initiale',
          }),
        }),
    );

    await page.goto('/seances/' + sessionId + '/modifier');
    await expect(page.getByRole('heading', { name: 'Modifier la séance' })).toBeVisible();
    await page.getByLabel('Note d’intention').fill('Intention locale à reprendre');
    await page.getByLabel('Durée prévue (min)').fill('52');
    await openDraftTools(page);
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(
      page.getByText('Brouillon de modification enregistré sur cet appareil.'),
    ).toBeVisible();
    const stored = await localDraft(page);
    expect(stored?.payload.expectedUpdatedAt).toBe(firstVersion);

    await page.reload();
    await expect(
      page.getByText('Brouillon de modification récupéré sur cet appareil.'),
    ).toBeVisible();
    await expect(page.getByLabel('Note d’intention')).toHaveValue('Intention locale à reprendre');
    await expect(page.getByLabel('Durée prévue (min)')).toHaveValue('52');

    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toContain('Effacer uniquement le brouillon');
      await dialog.dismiss();
    });
    await openDraftTools(page);
    await page.getByRole('button', { name: 'Effacer le brouillon de modification' }).click();
    expect(await localDraft(page)).not.toBeNull();

    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await openDraftTools(page);
    await page.getByRole('button', { name: 'Effacer le brouillon de modification' }).click();
    await expect.poll(localDraft.bind(null, page)).toBeNull();
    await expect(page.getByLabel('Note d’intention')).toHaveValue('Intention initiale');
  });

  test('detects a changed server revision without sending a stale modification', async ({
    page,
  }) => {
    await login(page);
    let currentVersion = firstVersion;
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
            updated_at: currentVersion,
            origin: 'planned',
            result_status: null,
            activity_type_id: activityId,
            planning_precision: 'date',
            planned_date: '2026-10-15',
            planned_time: null,
            planned_week_start: null,
            planned_duration_minutes: 40,
            planned_distance_meters: null,
            intention_note: 'Version serveur',
          }),
        }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/update_planned_session'),
      (route) => {
        writes += 1;
        return route.abort('failed');
      },
    );
    await page.goto('/seances/' + sessionId + '/modifier');
    await page.getByLabel('Note d’intention').fill('Ne pas écraser la version serveur');
    await openDraftTools(page);
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(
      page.getByText('Brouillon de modification enregistré sur cet appareil.'),
    ).toBeVisible();

    currentVersion = newVersion;
    await page.reload();
    await expect(
      page.getByText('Cette séance a été modifiée sur le serveur', { exact: false }),
    ).toBeVisible();
    await expect(page.getByLabel('Note d’intention')).toHaveValue(
      'Ne pas écraser la version serveur',
    );
    await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeDisabled();
    expect(writes).toBe(0);

    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await page
      .getByRole('button', { name: 'Abandonner le brouillon et reprendre la version serveur' })
      .click();
    await expect(page.getByLabel('Note d’intention')).toHaveValue('Version serveur');
    await expect.poll(localDraft.bind(null, page)).toBeNull();
    expect(writes).toBe(0);
  });

  test('a failed-to-confirm delete is not blindly repeated', async ({ page }) => {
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
            activity_type_id: activityId,
            planning_precision: 'date',
            planned_date: '2026-10-15',
            planned_time: null,
            planned_week_start: null,
            planned_duration_minutes: null,
            planned_distance_meters: null,
            intention_note: null,
          }),
        }),
    );
    let deletes = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/delete_planned_session'),
      (route) => {
        deletes += 1;
        return route.abort('failed');
      },
    );
    await page.goto('/seances/' + sessionId + '/modifier');
    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Supprimer cette séance' }).click();
    await expect(
      page.getByText('L’issue de la dernière opération est incertaine', { exact: false }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Supprimer cette séance' })).toBeDisabled();
    expect((await localDraft(page))?.payload.uncertainOperation).toBe('delete');
    await page.reload();
    await expect(
      page.getByText('L’issue de la dernière opération est incertaine', { exact: false }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Supprimer cette séance' })).toBeDisabled();
    expect(deletes).toBe(1);
  });
  test('an unconfirmed update is not submitted again automatically', async ({ page }) => {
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
            activity_type_id: activityId,
            planning_precision: 'date',
            planned_date: '2026-10-15',
            planned_time: null,
            planned_week_start: null,
            planned_duration_minutes: 40,
            planned_distance_meters: null,
            intention_note: 'Intention initiale',
          }),
        }),
    );
    let updates = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/update_planned_session'),
      (route) => {
        updates += 1;
        return route.abort('failed');
      },
    );
    await page.goto('/seances/' + sessionId + '/modifier');
    await page.getByLabel('Note d’intention').fill('Réponse incertaine');
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect(
      page.getByText('L’issue de la dernière opération est incertaine', { exact: false }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeDisabled();
    await page
      .getByRole('button', { name: 'Actualiser l’état de la séance, sans nouvel envoi' })
      .click();
    await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeDisabled();
    expect((await localDraft(page))?.payload.uncertainOperation).toBe('update');
    await page.reload();
    await expect(
      page.getByText('L’issue de la dernière opération est incertaine', { exact: false }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeDisabled();
    expect(updates).toBe(1);
  });

  test('a 200 update with no saved row does not report a false success', async ({ page }) => {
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
            activity_type_id: activityId,
            planning_precision: 'date',
            planned_date: '2026-10-15',
            planned_time: null,
            planned_week_start: null,
            planned_duration_minutes: 40,
            planned_distance_meters: null,
            intention_note: 'Intention initiale',
          }),
        }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/update_planned_session'),
      (route) => route.fulfill({ status: 200, contentType: 'application/json', body: 'null' }),
    );
    await page.goto('/seances/' + sessionId + '/modifier');
    await page.getByLabel('Note d’intention').fill('Réponse vide');
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect(
      page.getByText('Le serveur n’a pas confirmé cette modification', { exact: false }),
    ).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/seances/${sessionId}/modifier$`));
    await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeDisabled();
  });

  test('a definitive permission error does not masquerade as uncertain network state', async ({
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
            activity_type_id: activityId,
            planning_precision: 'date',
            planned_date: '2026-10-15',
            planned_time: null,
            planned_week_start: null,
            planned_duration_minutes: 40,
            planned_distance_meters: null,
            intention_note: 'Intention initiale',
          }),
        }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/update_planned_session'),
      (route) =>
        route.fulfill({
          status: 403,
          contentType: 'application/json',
          body: JSON.stringify({ code: '42501', message: 'permission denied' }),
        }),
    );
    await page.goto('/seances/' + sessionId + '/modifier');
    await page.getByLabel('Note d’intention').fill('Vérification des permissions');
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(
      page.getByText('L’issue de la dernière opération est incertaine', { exact: false }),
    ).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeEnabled();
    expect((await localDraft(page))?.payload.uncertainOperation).toBeUndefined();

    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await openDraftTools(page);
    await page.getByRole('button', { name: 'Effacer le brouillon de modification' }).click();
  });

  test('a 200 delete without the expected UUID never claims the session was removed', async ({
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
            activity_type_id: activityId,
            planning_precision: 'date',
            planned_date: '2026-10-15',
            planned_time: null,
            planned_week_start: null,
            planned_duration_minutes: 40,
            planned_distance_meters: null,
            intention_note: null,
          }),
        }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/delete_planned_session'),
      (route) => route.fulfill({ status: 200, contentType: 'application/json', body: 'null' }),
    );
    await page.goto('/seances/' + sessionId + '/modifier');
    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Supprimer cette séance' }).click();
    await expect(
      page.getByText('La suppression n’a pas reçu de confirmation exploitable', { exact: false }),
    ).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/seances/${sessionId}/modifier$`));
    await expect(page.getByRole('button', { name: 'Supprimer cette séance' })).toBeDisabled();
  });

  test('lets the user abandon an uncertain update only after a read-only server check', async ({
    page,
  }) => {
    await login(page);
    let reads = 0;
    let writes = 0;
    await page.route(
      (url) =>
        url.pathname.endsWith('/rest/v1/sessions') &&
        url.searchParams.get('id') === 'eq.' + sessionId,
      (route) => {
        reads += 1;
        return route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: JSON.stringify({
            id: sessionId,
            user_id: '00000000-0000-4000-8000-000000000001',
            updated_at: firstVersion,
            origin: 'planned',
            result_status: null,
            activity_type_id: activityId,
            planning_precision: 'date',
            planned_date: '2026-10-15',
            planned_time: null,
            planned_week_start: null,
            planned_duration_minutes: 40,
            planned_distance_meters: null,
            intention_note: 'Version confirmée sur le serveur',
          }),
        });
      },
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/update_planned_session'),
      (route) => {
        writes += 1;
        return route.abort('failed');
      },
    );
    await page.goto('/seances/' + sessionId + '/modifier');
    await page.getByLabel('Note d’intention').fill('Modification de résultat incertain');
    await openDraftTools(page);
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(
      page.getByText('Brouillon de modification enregistré sur cet appareil.'),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();

    await expect(
      page.getByText('L’issue de la dernière opération est incertaine', { exact: false }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeDisabled();
    expect(writes).toBe(1);

    // Reading the server never authorizes a second write automatically.
    await page
      .getByRole('button', { name: 'Actualiser l’état de la séance, sans nouvel envoi' })
      .click();
    await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeDisabled();
    expect(writes).toBe(1);

    // The user may explicitly discard only their local copy after another
    // current-server read and a visible confirmation dialog.
    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await page
      .getByRole('button', { name: 'Abandonner cette tentative et reprendre la version serveur' })
      .click();
    await expect(page.getByLabel('Note d’intention')).toHaveValue(
      'Version confirmée sur le serveur',
    );
    await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeEnabled();
    await expect.poll(localDraft.bind(null, page)).toBeNull();
    expect(writes).toBe(1);
    expect(reads).toBeGreaterThanOrEqual(3);
  });

  test('an uncertain deletion with inaccessible server row gives a safe way back', async ({
    page,
  }) => {
    await login(page);
    let present = true;
    let deletes = 0;
    await page.route(
      (url) =>
        url.pathname.endsWith('/rest/v1/sessions') &&
        url.searchParams.get('id') === 'eq.' + sessionId,
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: present
            ? JSON.stringify({
                id: sessionId,
                user_id: '00000000-0000-4000-8000-000000000001',
                updated_at: firstVersion,
                origin: 'planned',
                result_status: null,
                activity_type_id: activityId,
                planning_precision: 'date',
                planned_date: '2026-10-15',
                planned_time: null,
                planned_week_start: null,
                planned_duration_minutes: null,
                planned_distance_meters: null,
                intention_note: null,
              })
            : 'null',
        }),
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/delete_planned_session'),
      (route) => {
        deletes += 1;
        return route.abort('failed');
      },
    );
    await page.goto('/seances/' + sessionId + '/modifier');
    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Supprimer cette séance' }).click();
    await expect(
      page.getByText('L’issue de la dernière opération est incertaine', { exact: false }),
    ).toBeVisible();
    present = false;
    await page
      .getByRole('button', { name: 'Actualiser l’état de la séance, sans nouvel envoi' })
      .click();
    await expect(
      page.getByRole('link', { name: 'Retour à mes séances sans nouvel envoi' }),
    ).toBeVisible();
    await expect(
      page.getByText(/ne prouve pas à elle seule qu’elle a été supprimée/),
    ).toBeVisible();
    expect(deletes).toBe(1);
  });
});
