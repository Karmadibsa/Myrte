import { expect, test, type Page } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

async function login(page: Page) {
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(email!);
  await page.getByLabel('Mot de passe').fill(password!);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).not.toHaveURL(/\/connexion$/);
}

async function localRows(page: Page, kind: string) {
  await localDatabaseReady(page);
  return page.evaluate(async (requestedKind) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('myrte-local');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const rows = await new Promise<
      Array<{
        id: string;
        kind: string;
        payload: { clientRequestId?: string; [key: string]: unknown };
        status: string;
      }>
    >((resolve, reject) => {
      const tx = db.transaction('mutations', 'readonly');
      const request = tx.objectStore('mutations').getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return rows.filter((row) => row.kind === requestedKind);
  }, kind);
}

async function discardTestRows(page: Page, ids: string[]) {
  await localDatabaseReady(page);
  await page.evaluate(async (toDelete) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('myrte-local');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('mutations', 'readwrite');
      for (const id of toDelete) tx.objectStore('mutations').delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  }, ids);
}

test.describe('explicit rescue after uncertain server response', () => {
  test.skip(!email || !password, 'Only local synthetic E2E accounts are supported');

  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('a successful HTTP status with an empty response does not falsely confirm a save', async ({
    page,
  }) => {
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_spontaneous_session_idempotent'),
      (route) => route.fulfill({ status: 200, contentType: 'application/json', body: 'null' }),
    );

    await page.goto('/seances/spontanee');
    await page.getByLabel('Durée réelle (min)').fill('18');
    await page.getByRole('button', { name: 'Enregistrer l’activité' }).click();

    await expect(
      page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Enregistrer l’activité' })).toBeDisabled();
    await expect(page).toHaveURL(/\/seances\/spontanee$/);
  });

  test('spontaneous activity keeps its original request ID without automatic retry', async ({
    page,
  }) => {
    let attempts = 0;
    let firstRequestId: string | undefined;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_spontaneous_session_idempotent'),
      async (route) => {
        attempts += 1;
        firstRequestId = (route.request().postDataJSON() as { p_client_request_id: string })
          .p_client_request_id;
        await route.abort('failed');
      },
    );

    await page.goto('/seances/spontanee');
    await page.getByLabel('Durée réelle (min)').fill('24');
    await page.getByRole('button', { name: 'Enregistrer l’activité' }).click();
    await expect(
      page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }),
    ).toBeVisible();
    expect(attempts).toBe(1);
    await expect(page.getByRole('button', { name: 'Enregistrer l’activité' })).toBeDisabled();

    await page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }).click();
    await expect(page.getByText(/Tentative conservée sur cet appareil/)).toBeVisible();
    const items = await localRows(page, 'create_spontaneous_session');
    try {
      expect(items).toHaveLength(1);
      expect(items[0].payload.clientRequestId).toBe(firstRequestId);
      expect(items[0].payload.actualDurationMinutes).toBe(24);
      expect(items[0].status).toBe('failed');
      expect(items[0]).toEqual(
        expect.objectContaining({
          lastError: 'rpc_unconfirmed',
          uncertainServerOutcome: true,
          dispatchAttempted: true,
        }),
      );
      await page.evaluate(() => window.dispatchEvent(new Event('online')));
      await expect(
        page.getByRole('button', { name: 'Vérifier cet enregistrement sur le serveur' }),
      ).toBeVisible();
      expect(attempts).toBe(1);
    } finally {
      await discardTestRows(
        page,
        items.map((item) => item.id),
      );
    }
  });

  test('flexible planning is rescued with the same clientRequestId', async ({ page }) => {
    let attempts = 0;
    let firstRequestId: string | undefined;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/create_planned_session'),
      async (route) => {
        attempts += 1;
        firstRequestId = (route.request().postDataJSON() as { p_client_request_id: string })
          .p_client_request_id;
        await route.abort('failed');
      },
    );

    await page.goto('/semaine?mode=souple');
    await page.getByLabel('Précision').selectOption('week');
    await page.getByLabel('Note d’intention').fill('E2E — essai de sauvegarde locale');
    await page.getByRole('button', { name: 'Ajouter' }).click();
    await expect(
      page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }).click();
    await expect(page.getByText(/Tentative conservée sur cet appareil/)).toBeVisible();

    const items = await localRows(page, 'create_planned_session');
    try {
      expect(items).toHaveLength(1);
      expect(items[0].payload.clientRequestId).toBe(firstRequestId);
      expect(items[0].payload.intentionNote).toBe('E2E — essai de sauvegarde locale');
      expect(items[0].status).toBe('failed');
      expect(items[0]).toEqual(
        expect.objectContaining({
          lastError: 'rpc_unconfirmed',
          uncertainServerOutcome: true,
          dispatchAttempted: true,
        }),
      );
      await page.evaluate(() => window.dispatchEvent(new Event('online')));
      await expect(
        page.getByRole('button', { name: 'Vérifier cet enregistrement sur le serveur' }),
      ).toBeVisible();
      expect(attempts).toBe(1);
    } finally {
      await discardTestRows(
        page,
        items.map((item) => item.id),
      );
    }
  });

  test('an uncertain weekly review preserves its request and cannot be auto-resubmitted', async ({
    page,
  }) => {
    let attempts = 0;
    let firstRequestId: string | undefined;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/submit_weekly_review'),
      async (route) => {
        attempts += 1;
        firstRequestId = (route.request().postDataJSON() as { p_client_request_id: string })
          .p_client_request_id;
        await route.abort('failed');
      },
    );
    await page.goto('/suivi/bilans');
    await page
      .getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?')
      .fill('E2E — bilan perdu puis retrouvé');
    await page.getByLabel('Je ne sais pas encore').check();
    await page.getByRole('button', { name: /Enregistrer le bilan|Mettre à jour le bilan/ }).click();
    await expect(
      page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Conserver cette tentative sur cet appareil' }).click();
    await expect(page.getByText(/Tentative de bilan conservée/)).toBeVisible();

    const items = await localRows(page, 'submit_weekly_review');
    try {
      expect(items).toHaveLength(1);
      expect(items[0].payload.clientRequestId).toBe(firstRequestId);
      expect(items[0].payload.helpedOrComplicatedText).toBe('E2E — bilan perdu puis retrouvé');
      expect(items[0].status).toBe('failed');
      expect(items[0]).toEqual(
        expect.objectContaining({
          lastError: 'rpc_unconfirmed',
          uncertainServerOutcome: true,
          dispatchAttempted: true,
        }),
      );
      await page.evaluate(() => window.dispatchEvent(new Event('online')));
      await expect(
        page.getByRole('button', { name: 'Vérifier cet enregistrement sur le serveur' }),
      ).toBeVisible();
      expect(attempts).toBe(1);
    } finally {
      await discardTestRows(
        page,
        items.map((item) => item.id),
      );
    }
  });
});
