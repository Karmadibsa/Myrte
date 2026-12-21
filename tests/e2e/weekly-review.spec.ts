import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

function mondayWeeksAgo(weeksAgo: number) {
  const value = new Date();
  value.setHours(12, 0, 0, 0);
  const day = value.getDay() || 7;
  value.setDate(value.getDate() - day + 1 - weeksAgo * 7);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const date = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${date}`;
}

test.describe('weekly review lifecycle', () => {
  test.skip(!email || !password, 'MYRTE_E2E_EMAIL and MYRTE_E2E_PASSWORD are required');

  test.beforeEach(async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
  });

  test('creates or refreshes a past review then updates it with optimistic concurrency', async ({
    page,
  }) => {
    const weekStart = mondayWeeksAgo(8);

    await page.goto('/suivi/bilans');
    await expect(page.getByRole('heading', { name: 'Bilans', exact: true })).toBeVisible();

    const tuesday = new Date(`${weekStart}T12:00:00`);
    tuesday.setDate(tuesday.getDate() + 1);
    const wrongWeekDate = [
      tuesday.getFullYear(),
      String(tuesday.getMonth() + 1).padStart(2, '0'),
      String(tuesday.getDate()).padStart(2, '0'),
    ].join('-');

    await page.getByLabel('Semaine du').fill(wrongWeekDate);
    await page.getByRole('button', { name: /Enregistrer le bilan|Mettre à jour le bilan/ }).click();
    await expect(page.getByRole('alert')).toContainText(
      'Choisissez un lundi valide, sans dépasser la semaine actuelle.',
    );

    await page.getByLabel('Semaine du').fill(weekStart);
    await page
      .getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?')
      .fill('E2E — première version du bilan synthétique.');

    // Rien n'est coché d'avance : sans réponse, le bilan n'est pas envoyé.
    if (await page.getByRole('button', { name: 'Enregistrer le bilan' }).isVisible()) {
      for (const answer of ['Oui', 'Non', 'Je ne sais pas encore']) {
        await expect(page.getByLabel(answer)).not.toBeChecked();
      }
      await page.getByRole('button', { name: 'Enregistrer le bilan' }).click();
      await expect(page.getByRole('alert')).toContainText('pour enregistrer');
    }
    await page.getByLabel('Oui').check();

    await page.getByRole('button', { name: /Enregistrer le bilan|Mettre à jour le bilan/ }).click();

    await expect(
      page.getByText(
        'Un bilan existe déjà pour cette semaine. L’enregistrement applique un contrôle de conflit avec la version de départ.',
      ),
    ).toBeVisible();

    await page
      .getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?')
      .fill('E2E — deuxième version du bilan synthétique.');
    await page.getByLabel('Non').check();
    await page.getByRole('button', { name: 'Mettre à jour le bilan' }).click();

    await expect(
      page.getByLabel('Qu’est-ce qui vous a aidé ou compliqué la semaine ?'),
    ).toHaveValue('E2E — deuxième version du bilan synthétique.');
    await expect(page.getByLabel('Non')).toBeChecked();
    await expect(page.getByRole('button', { name: /^Semaine du .+ — Non$/ })).toBeVisible();
  });
});
