import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

test.describe('weekly drafts are isolated by week across tabs', () => {
  test.skip(!email || !password, 'Local synthetic E2E account required');

  test('a stale tab cannot replace the current week but can save another week', async ({
    page,
    context,
  }) => {
    await context.route(
      (url) => url.pathname.endsWith('/rest/v1/weekly_reviews'),
      (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    );

    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    const tabB = await context.newPage();
    await Promise.all([page.goto('/suivi/bilans'), tabB.goto('/suivi/bilans')]);
    await expect(
      page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }),
    ).toBeEnabled();
    await expect(
      tabB.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }),
    ).toBeEnabled();

    const thisWeek = await page.getByLabel('Semaine du').inputValue();
    const lastWeek = await page.evaluate((week) => {
      const date = new Date(week + 'T12:00:00');
      date.setDate(date.getDate() - 7);
      return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
      ].join('-');
    }, thisWeek);

    await page
      .getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?')
      .fill('A — brouillon de la semaine actuelle');
    await page.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(page.getByText('Brouillon de bilan enregistré sur cet appareil.')).toBeVisible();

    await tabB
      .getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?')
      .fill('B — édition obsolète');
    await tabB.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(
      tabB.getByText('Ce bilan local a été modifié dans un autre onglet', { exact: false }),
    ).toBeVisible();
    await expect(tabB.getByRole('button', { name: 'Enregistrer le bilan' })).toBeDisabled();

    // A conflict in week N must not prevent independent writing in week N-1.
    await tabB.getByLabel('Semaine du').fill(lastWeek);
    await expect(
      tabB.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }),
    ).toBeEnabled();
    await tabB
      .getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?')
      .fill('B — autre semaine');
    await tabB.getByRole('button', { name: 'Enregistrer le brouillon maintenant' }).click();
    await expect(tabB.getByText('Brouillon de bilan enregistré sur cet appareil.')).toBeVisible();

    // Clean up synthetic local data without changing the server.
    tabB.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await tabB.getByRole('button', { name: 'Effacer le brouillon du bilan' }).click();

    page.once('dialog', async (dialog) => {
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Effacer le brouillon du bilan' }).click();
    await tabB.close();
  });
});
