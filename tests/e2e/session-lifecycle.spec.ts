import { expect, test } from '@playwright/test';

const email = process.env.MYRTE_E2E_EMAIL;
const password = process.env.MYRTE_E2E_PASSWORD;

function tomorrowIsoDate() {
  const value = new Date();
  value.setHours(12, 0, 0, 0);
  value.setDate(value.getDate() + 1);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

test.describe('planned session lifecycle', () => {
  test.skip(!email || !password, 'MYRTE_E2E_EMAIL and MYRTE_E2E_PASSWORD are required');

  test.beforeEach(async ({ page }) => {
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email!);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);
  });

  test('shows an error for an unavailable edit target instead of loading forever', async ({
    page,
  }) => {
    await page.goto('/seances/11111111-1111-4111-8111-111111111111/modifier');
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByText('Chargement…')).toHaveCount(0);
  });

  test('create, move, update and delete a planned session through the real UI', async ({
    page,
  }) => {
    await page.goto('/semaine');
    await expect(page.getByRole('heading', { name: 'Ma semaine' })).toBeVisible();

    const sessionLinks = page.locator('a[href^="/seances/"]');
    const beforeHrefs = await sessionLinks.evaluateAll((nodes) =>
      nodes
        .map((node) => node.getAttribute('href'))
        .filter((href): href is string => Boolean(href)),
    );

    await page.getByRole('button', { name: 'Prévoir une séance', exact: true }).click();
    const creationForm = page.locator('form').filter({
      has: page.getByRole('heading', { name: 'Prévoir une séance' }),
    });

    await creationForm.getByLabel('Précision').selectOption({ label: 'À placer dans la semaine' });
    await creationForm.getByLabel('Durée prévue (min)').fill('35');
    await creationForm.getByLabel('Note d’intention').fill('E2E — séance temporaire');
    await creationForm.getByRole('button', { name: 'Ajouter' }).click();

    let sessionHref: string | null = null;

    await expect
      .poll(async () => {
        const currentHrefs = await sessionLinks.evaluateAll((nodes) =>
          nodes
            .map((node) => node.getAttribute('href'))
            .filter((href): href is string => Boolean(href)),
        );
        sessionHref = currentHrefs.find((href) => !beforeHrefs.includes(href)) ?? null;
        return sessionHref;
      })
      .not.toBeNull();

    if (!sessionHref) throw new Error('e2e_created_session_link_not_found');
    const sessionId = sessionHref.split('/').filter(Boolean).at(-1);
    if (!sessionId) throw new Error('e2e_created_session_id_not_found');

    try {
      await page.goto(sessionHref);
      await expect(
        page.getByRole('heading', { name: 'Comment s’est passée votre séance ?' }),
      ).toBeVisible();

      await page.getByLabel('Déplacée / reportée').check();
      await page.getByRole('button', { name: 'Choisir le nouveau moment' }).click();

      await expect(
        page.getByRole('heading', { name: 'Déplacer / reporter la séance' }),
      ).toBeVisible();

      const targetDate = tomorrowIsoDate();
      await page.getByLabel('Précision').selectOption({ label: 'Jour' });
      await page.getByLabel('Date').fill(targetDate);
      await page.getByText('Changer aussi l’activité ou la durée').click();
      await page.getByLabel('Durée prévue (min)').fill('40');
      await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();

      await expect(page).toHaveURL(new RegExp(`/seances/${sessionId}$`));
      // La date s'affiche en clair (« samedi 19 décembre »), jamais en AAAA-MM-JJ.
      const targetLabel = new Intl.DateTimeFormat('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(new Date(`${targetDate}T12:00:00`));
      await expect(page.getByText(targetLabel, { exact: false }).first()).toBeVisible();

      await page.getByRole('link', { name: 'Modifier les détails de la séance' }).click();
      await expect(page.getByRole('heading', { name: 'Modifier la séance' })).toBeVisible();

      page.once('dialog', (dialog) => dialog.accept());
      await page.getByRole('button', { name: 'Supprimer cette séance' }).click();
      await expect(page).toHaveURL(/\/semaine$/);
    } finally {
      if (!page.isClosed()) {
        await page.goto(`/seances/${sessionId}/modifier`).catch(() => undefined);
        const deleteButton = page.getByRole('button', { name: 'Supprimer cette séance' });
        if (await deleteButton.isVisible().catch(() => false)) {
          page.once('dialog', (dialog) => dialog.accept());
          await deleteButton.click().catch(() => undefined);
          await page.waitForURL(/\/semaine$/).catch(() => undefined);
        }
      }
    }
  });
});
