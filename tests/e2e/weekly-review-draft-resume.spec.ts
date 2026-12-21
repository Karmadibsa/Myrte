import { expect, test, type Page } from '@playwright/test';
import { localDatabaseReady } from './settle';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;
const marker = 'E2E — bilan personnel resté dans le navigateur';

function mondayWeeksAgo(weeksAgo: number) {
  const value = new Date();
  value.setHours(12, 0, 0, 0);
  value.setDate(value.getDate() - (value.getDay() || 7) + 1 - weeksAgo * 7);
  return [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, '0'),
    String(value.getDate()).padStart(2, '0'),
  ].join('-');
}

async function readReviewDrafts(page: Page) {
  await localDatabaseReady(page);
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('myrte-local');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const rows = await new Promise<
      Array<{
        id: string;
        payload: {
          weekStart: string;
          reflection: string;
          clientRequestId: string;
          expectedUpdatedAt: string | null;
        };
      }>
    >((resolve, reject) => {
      const tx = db.transaction('drafts', 'readonly');
      const request = tx.objectStore('drafts').getAll();
      request.onsuccess = () =>
        resolve(request.result.filter((row) => row.kind === 'weekly_review'));
      request.onerror = () => reject(request.error);
    });
    db.close();
    return rows;
  });
}

test.describe('per-week local review drafts', () => {
  test.skip(!email || !password, 'Synthetic local E2E credentials required');

  test('retains different weeks separately and restores text after reload', async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    const weekA = mondayWeeksAgo(9);
    const weekB = mondayWeeksAgo(10);
    await page.goto('/suivi/bilans');
    await expect(page.getByRole('heading', { name: 'Bilans', exact: true })).toBeVisible();
    await page.getByLabel('Semaine du').fill(weekA);
    await expect(
      page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }),
    ).toBeEnabled();

    await page.getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?').fill(marker);
    await page.getByLabel('Je ne sais pas encore').check();
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(page.getByText('Brouillon de bilan enregistré sur cet appareil.')).toBeVisible();

    const before = (await readReviewDrafts(page)).find((d) => d.payload.weekStart === weekA);
    expect(before?.payload.reflection).toBe(marker);

    await page.getByLabel('Semaine du').fill(weekB);
    await expect(
      page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }),
    ).toBeEnabled();
    await expect(
      page.getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?'),
    ).not.toHaveValue(marker);
    await page
      .getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?')
      .fill('Autre semaine');
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(page.getByText('Brouillon de bilan enregistré sur cet appareil.')).toBeVisible();

    await page.reload();
    await page.getByLabel('Semaine du').fill(weekA);
    await expect(page.getByText('Brouillon de bilan récupéré pour cette semaine.')).toBeVisible();
    await expect(
      page.getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?'),
    ).toHaveValue(marker);
    const after = (await readReviewDrafts(page)).find((d) => d.payload.weekStart === weekA);
    expect(after?.payload.clientRequestId).toBe(before?.payload.clientRequestId);

    page.once('dialog', async (dialog) => {
      await dialog.dismiss();
    });
    await page.getByRole('button', { name: 'Effacer le brouillon du bilan' }).click();
    await expect(
      page.getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?'),
    ).toHaveValue(marker);

    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Effacer le brouillon du bilan' }).click();
    await expect(page.getByText('Brouillon de bilan récupéré pour cette semaine.')).toHaveCount(0);
    expect((await readReviewDrafts(page)).some((d) => d.payload.weekStart === weekA)).toBe(false);

    // Remove only the second synthetic draft. No server mutation was made.
    await page.getByLabel('Semaine du').fill(weekB);
    await expect(page.getByRole('button', { name: 'Effacer le brouillon du bilan' })).toBeEnabled();
    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Effacer le brouillon du bilan' }).click();
  });
});
