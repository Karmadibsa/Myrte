import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('authenticated product shell', () => {
  test.skip(!email || !password, 'MYRTE_E2E_EMAIL and MYRTE_E2E_PASSWORD are required');

  test.beforeEach(async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
  });

  for (const route of [
    ['/accueil', 'Accueil'],
    ['/semaine', 'Ma semaine'],
    ['/seances/spontanee', 'Ajouter une activité spontanée'],
    ['/suivi/historique', 'Historique'],
    ['/suivi/bilans', 'Bilans'],
    ['/suivi/tendances', 'Tendances'],
    ['/cercle', 'Cercle'],
    ['/profil', 'Profil et repères'],
    ['/parametres/activites', 'Mes activités'],
    ['/parametres/confidentialite', 'Confidentialité et partage'],
    ['/parametres/notifications', 'Notifications'],
    ['/parametres/donnees', 'Mes données'],
    ['/etude', 'Étude'],
  ] as const) {
    test(`${route[0]} is reachable`, async ({ page }) => {
      await page.goto(route[0]);
      await expect(page.getByRole('heading', { name: route[1], exact: true })).toBeVisible();
    });
  }

  test('home summary failure remains recoverable without losing navigation', async ({ page }) => {
    let simulateFailure = true;
    await page.route(
      (url) => url.pathname.endsWith('/rpc/get_home_summary'),
      async (route) => {
        if (simulateFailure) {
          await route.abort('failed');
        } else {
          await route.continue();
        }
      },
    );

    await page.goto('/accueil');
    await expect(page.getByRole('heading', { name: 'Accueil' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Réessayer le chargement' })).toBeVisible();
    await expect(
      page
        .getByRole('navigation', { name: 'Navigation principale' })
        .getByRole('link', { name: 'Aujourd’hui' }),
    ).toBeVisible();

    simulateFailure = false;
    await page.getByRole('button', { name: 'Réessayer le chargement' }).click();
    await expect(page.getByRole('heading', { name: 'Prévu prochainement' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Réessayer le chargement' })).toHaveCount(0);
  });

  test('main navigation reaches core pages and privacy settings', async ({ page }) => {
    const nav = page.getByRole('navigation', { name: 'Navigation principale' });
    await expect(nav).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Aujourd’hui' })).toBeVisible();
    await nav.getByRole('link', { name: 'Profil' }).click();
    await page
      .getByRole('navigation', { name: 'Pages de la rubrique Profil' })
      .getByRole('link', { name: 'Mes données' })
      .click();
    await expect(page).toHaveURL(/\/parametres\/donnees$/);
    await expect(page.getByRole('heading', { name: 'Mes données' })).toBeVisible();
    await nav.getByRole('link', { name: 'Aujourd’hui' }).click();
    await page
      .getByRole('navigation', { name: 'Pages de la rubrique Aujourd’hui' })
      .getByRole('link', { name: 'Ma semaine' })
      .click();
    await expect(page).toHaveURL(/\/semaine$/);
    await expect(nav.getByRole('link', { name: 'Aujourd’hui' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('core authenticated pages have no automatic axe violations', async ({ page }) => {
    for (const route of [
      '/accueil',
      '/semaine',
      '/seances/spontanee',
      '/suivi/historique',
      '/suivi/bilans',
      '/suivi/tendances',
      '/cercle',
      '/profil',
      '/parametres/activites',
      '/parametres/confidentialite',
      '/parametres/notifications',
      '/parametres/donnees',
      '/etude',
    ]) {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      // Les entrées animées passent par des états translucides : on mesure l'écran posé.
      await page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((animation) => animation.timeline === document.timeline)
            .map((animation) => animation.finished.catch(() => undefined)),
        ),
      );
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations, route).toEqual([]);
    }
  });

  test('sign-out clears local drafts and queued mutations', async ({ page }) => {
    await page.goto('/semaine');
    await expect(page.getByRole('heading', { name: 'Semaine', exact: true })).toBeVisible();
    await expect
      .poll(async () =>
        page.evaluate(async () => {
          const databases = await indexedDB.databases();
          return databases.some(
            (entry) => entry.name === 'myrte-local' && (entry.version ?? 0) >= 10,
          );
        }),
      )
      .toBe(true);

    await page.evaluate(async () => {
      let userId: string | null = null;

      for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index);
        if (!key) continue;
        const raw = window.localStorage.getItem(key);
        if (!raw) continue;

        try {
          const parsed = JSON.parse(raw);
          const candidate = parsed?.user?.id;
          if (typeof candidate === 'string') {
            userId = candidate;
            break;
          }
        } catch {
          // Ignore unrelated localStorage values.
        }
      }

      if (!userId) throw new Error('e2e_authenticated_user_not_found');

      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('myrte-local');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
      });

      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(['drafts', 'mutations'], 'readwrite');

        transaction.objectStore('drafts').put({
          id: 'e2e-draft',
          userId,
          kind: 'planned_session',
          payload: { synthetic: true },
          updatedAt: new Date().toISOString(),
        });

        transaction.objectStore('mutations').put({
          id: 'create_planned_session:44444444-4444-4444-8444-444444444444',
          userId,
          kind: 'create_planned_session',
          payload: {
            activityTypeId: '55555555-5555-4555-8555-555555555555',
            clientRequestId: '44444444-4444-4444-8444-444444444444',
            planningPrecision: 'date',
            plannedDate: '2099-10-07',
            secondaryReasonIds: [],
          },
          status: 'pending',
          attemptCount: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          expiresAt: '2099-10-14T08:00:00.000Z',
        });

        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });

      db.close();
    });

    await page.goto('/profil');
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Se déconnecter' }).click();
    await expect(page).toHaveURL(/\/connexion$/);

    await expect
      .poll(async () =>
        page.evaluate(async () => {
          const db = await new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open('myrte-local');
            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
          });

          const counts = await new Promise<{ drafts: number; mutations: number }>(
            (resolve, reject) => {
              const transaction = db.transaction(['drafts', 'mutations'], 'readonly');
              const draftRequest = transaction.objectStore('drafts').count();
              const mutationRequest = transaction.objectStore('mutations').count();

              transaction.oncomplete = () =>
                resolve({
                  drafts: draftRequest.result,
                  mutations: mutationRequest.result,
                });
              transaction.onerror = () => reject(transaction.error);
              transaction.onabort = () => reject(transaction.error);
            },
          );

          db.close();
          return counts;
        }),
      )
      .toEqual({ drafts: 0, mutations: 0 });
  });
});
