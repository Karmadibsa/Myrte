import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('read-only recovery for local queue status', () => {
  test.skip(!email || !password, 'Synthetic local E2E credentials required');

  test('a failed local read offers refresh without dispatching an offline RPC', async ({
    page,
  }) => {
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

    // One transient IndexedDB cleanup/read error. It is intentionally
    // injected after the page loads so the current session is not purged.
    await page.evaluate(() => {
      const original = IDBDatabase.prototype.transaction;
      let failOnce = true;
      IDBDatabase.prototype.transaction = function (names, mode, options) {
        const stores = typeof names === 'string' ? [names] : Array.from(names);
        if (
          failOnce &&
          this.name === 'myrte-local' &&
          mode === 'readwrite' &&
          stores.includes('drafts') &&
          stores.includes('mutations')
        ) {
          failOnce = false;
          throw new DOMException('synthetic transient IndexedDB read failure', 'UnknownError');
        }
        return original.call(this, names, mode!, options);
      };
      window.dispatchEvent(new Event('focus'));
    });

    const status = page.getByRole('complementary', { name: 'État de synchronisation' });
    await expect(status.getByText(/Impossible de lire les saisies/)).toBeVisible();
    await expect(
      status.getByRole('button', { name: 'Actualiser les saisies locales' }),
    ).toBeVisible();

    await status.getByRole('button', { name: 'Actualiser les saisies locales' }).click();
    await expect(status.getByText(/Impossible de lire les saisies/)).toHaveCount(0);
    expect(replayRequests).toBe(0);
  });
});
