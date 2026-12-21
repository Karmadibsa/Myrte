import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('week summary recovery', () => {
  test.skip(!email || !password, 'Synthetic E2E credentials required');

  test.afterEach(async ({ page }) => {
    if (page.isClosed() || !page.url().includes('/semaine')) return;
    await page
      .evaluate(async () => {
        const opened = indexedDB.open('myrte-local');
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          opened.onsuccess = () => resolve(opened.result);
          opened.onerror = () => reject(opened.error);
        });
        try {
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction('drafts', 'readwrite');
            const rows = tx.objectStore('drafts');
            const query = rows.getAll();
            query.onsuccess = () => {
              for (const draft of query.result) {
                if (
                  draft.kind === 'planned_session' &&
                  draft.payload?.intentionNote === 'E2E - requête incertaine'
                ) {
                  rows.delete(draft.id);
                }
              }
            };
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
          });
        } finally {
          db.close();
        }
      })
      .catch(() => {});
  });

  test('does not confuse network failure and empty week', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).toHaveURL(/\/accueil$/);
    // L’accueil lit aussi la semaine (bandeau des sept jours) : on attend qu’il ait fini avant
    // d’injecter la panne, qui ne doit viser que la page Ma semaine.
    await page.waitForLoadState('networkidle');
    let reads = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/get_week_sessions'),
      (route) => {
        reads += 1;
        return reads === 1
          ? route.abort('failed')
          : route.fulfill({
              status: 200,
              contentType: 'application/json',
              body: '[]',
            });
      },
    );
    await page.goto('/semaine');

    await expect(
      page.getByText(/Impossible de vérifier les séances de cette semaine/),
    ).toBeVisible();
    await expect(page.getByText('Aucune séance prévue ou réalisée cette semaine.')).toHaveCount(0);
    await page.getByRole('button', { name: 'Réessayer le chargement de la semaine' }).click();
    await expect(page.getByText('Aucune séance prévue ou réalisée cette semaine.')).toBeVisible();
    expect(reads).toBe(2);
  });
  test('restores a potentially sent request without issuing it twice', async ({ page }) => {
    const activityId = 'e1111111-1111-4111-8111-111111111111';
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
      (url) => url.pathname.endsWith('/rpc/get_week_sessions'),
      (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    );
    let dispatches = 0;
    let receiptReads = 0;
    await page.route(
      (url) => url.pathname.endsWith('/rest/v1/sessions'),
      (route) => {
        receiptReads += 1;
        const filters = new URL(route.request().url()).searchParams;
        expect(filters.get('client_request_id')).toMatch(/^eq\.[0-9a-f-]{36}$/i);
        expect(filters.get('origin')).toBe('eq.planned');
        return route.fulfill({
          status: 200,
          contentType: 'application/vnd.pgrst.object+json',
          body: 'null',
        });
      },
    );
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_planned_session'),
      (route) => {
        dispatches += 1;
        return route.abort('failed');
      },
    );
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/semaine?mode=souple');
    await expect(page.getByRole('combobox', { name: /^Activité/ })).toBeEnabled();
    await page.getByLabel('Note d’intention').fill('E2E - requête incertaine');
    await page.getByRole('button', { name: 'Ajouter' }).click();
    await expect(
      page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }),
    ).toBeVisible();
    expect(dispatches).toBe(1);

    await page.reload();
    await expect(page.getByRole('button', { name: 'Ajouter' })).toBeDisabled();
    await expect(
      page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }),
    ).toBeEnabled();
    await page.getByRole('button', { name: 'Vérifier sur le serveur, sans nouvel envoi' }).click();
    await expect(page.getByText(/Cette lecture ne retrouve pas encore la séance/)).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }),
    ).toBeEnabled();
    expect(receiptReads).toBe(1);
    expect(dispatches).toBe(1);
  });
});
