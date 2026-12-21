import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('read-only recovery for local queue status', () => {
  test.skip(!email || !password, 'Synthetic local E2E credentials required');

  test('a failed local read offers refresh without dispatching an offline RPC', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const original = IDBDatabase.prototype.transaction;
      IDBDatabase.prototype.transaction = function (names, mode, options) {
        const flags = window as unknown as { __myrteIdbFailOnce?: boolean };
        const stores = typeof names === 'string' ? [names] : Array.from(names);
        if (
          flags.__myrteIdbFailOnce &&
          this.name === 'myrte-local' &&
          mode === 'readwrite' &&
          stores.includes('drafts') &&
          stores.includes('mutations')
        ) {
          throw new DOMException('synthetic transient IndexedDB read failure', 'UnknownError');
        }
        return original.call(this, names, mode!, options);
      };
    });
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/semaine');
    await expect(page.getByRole('heading', { name: /semaine/i }).first()).toBeVisible();

    let replayRequests = 0;
    await page.route(
      /\/rpc\/(create_planned_session|create_spontaneous_session_idempotent|record_session_result_idempotent|submit_weekly_review)$/,
      (route) => {
        replayRequests += 1;
        return route.abort();
      },
    );

    // Erreur IndexedDB transitoire, déclenchée après le chargement de la
    // page pour ne pas purger la session courante. Dexie garde sa propre référence
    // à la transaction : le correctif est donc posé avant le chargement (voir
    // addInitScript plus haut) et armé ici par un drapeau.
    await page.evaluate(() => {
      (window as unknown as { __myrteIdbFailOnce: boolean }).__myrteIdbFailOnce = true;
      window.dispatchEvent(new Event('focus'));
    });

    const status = page.getByRole('complementary', { name: 'État de synchronisation' });
    await expect(status.getByText(/Impossible de vérifier les saisies conservées/)).toBeVisible();
    await expect(
      status.getByRole('button', { name: 'Actualiser les saisies locales' }),
    ).toBeVisible();

    // L'application relit seule la file locale et remplace le bouton à chaque
    // relecture échouée : on déclenche le clic sans attendre la stabilité, puis on
    // lève la panne pour que la relecture manuelle réussisse.
    const refreshButton = status.getByRole('button', { name: 'Actualiser les saisies locales' });
    await page.evaluate(() => {
      (window as unknown as { __myrteIdbFailOnce: boolean }).__myrteIdbFailOnce = false;
    });
    // Si la relecture automatique a déjà réussi, le bouton a disparu : ne pas l'attendre
    // jusqu'à la fin du test, le résultat se vérifie juste après.
    await refreshButton.dispatchEvent('click', undefined, { timeout: 1000 }).catch(() => undefined);
    await expect(status.getByText(/Impossible de vérifier les saisies conservées/)).toHaveCount(0);
    expect(replayRequests).toBe(0);
  });
});
