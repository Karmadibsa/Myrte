import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('remote IndexedDB purge must fail closed', () => {
  test.skip(!email || !password, 'Synthetic E2E account required');

  test('a rejected remote purge blocks protected pages even after reload', async ({
    page,
    context,
  }) => {
    await context.addInitScript(() => {
      const original = IDBDatabase.prototype.transaction;
      IDBDatabase.prototype.transaction = function (storeNames, mode, options) {
        const stores = typeof storeNames === 'string' ? [storeNames] : Array.from(storeNames);
        if (
          (window as unknown as { __myrteIdbFault?: boolean }).__myrteIdbFault &&
          this.name === 'myrte-local' &&
          mode === 'readwrite' &&
          stores.includes('drafts') &&
          stores.includes('mutations')
        ) {
          throw new DOMException('synthetic IndexedDB deletion fault', 'UnknownError');
        }
        return original.call(this, storeNames, mode!, options);
      };
    });
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
    await page.goto('/semaine');
    await expect(page.getByRole('heading', { name: 'Ma semaine' })).toBeVisible();

    // Dexie garde sa propre référence à la transaction IndexedDB : le correctif
    // doit être installé avant le chargement de l'application (addInitScript) et
    // n'agit que lorsque le drapeau est levé. Seule la suppression déclenchée par
    // la purge distante est visée ; aucune donnée réelle n'est concernée.
    await page.evaluate(() => {
      (window as unknown as { __myrteIdbFault: boolean }).__myrteIdbFault = true;
    });

    const otherTab = await context.newPage();
    await otherTab.goto('/semaine');
    await expect(otherTab.getByRole('heading', { name: 'Ma semaine' })).toBeVisible();

    await otherTab.evaluate(() => {
      const channel = new BroadcastChannel('myrte-local-purge-v1');
      channel.postMessage('purge');
      channel.close();
    });

    try {
      await expect(
        page.getByRole('heading', {
          name: 'Impossible de sécuriser les données locales',
        }),
      ).toBeVisible();
      await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toHaveCount(0);

      // A reload drops the in-memory flag but not the fixed storage sentinel.
      await page.reload();
      await expect(
        page.getByRole('heading', {
          name: 'Impossible de sécuriser les données locales',
        }),
      ).toBeVisible();
      await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toHaveCount(0);
    } finally {
      await otherTab.close();
    }
  });
});
