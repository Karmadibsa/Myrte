import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { settle } from './settle';

const password = process.env.MYRTE_E2E_PASSWORD;
const email = 'ptest02@myrte.local';

test.describe('semaine-type', () => {
  test.skip(!password, 'MYRTE_E2E_PASSWORD is required');

  test('prépare un créneau, le retrouve dans la semaine suivante, allège la semaine, puis retire tout', async ({
    page,
  }) => {
    test.slow(); // Deux délais d’annulation de cinq secondes.
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill(email);
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    await page.goto('/semaine');
    await page.getByRole('link', { name: 'Préparer ma semaine-type' }).click();
    // Les sports d'abord : ni nombre de séances, ni jour suggéré.
    await expect(page.getByRole('button', { name: 'Continuer' })).toBeDisabled();
    await page.getByRole('button', { name: 'Course', exact: true }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();

    for (const day of ['Mardi', 'Vendredi']) {
      await page
        .getByRole('button', { name: /^(Course|Ajouter un créneau)$/ })
        .first()
        .click();
      await page.getByLabel('Activité').selectOption({ label: 'Course' });
      await page.getByRole('button', { name: 'Enregistrer ce créneau' }).click();
      await expect(page.getByRole('alert')).toContainText('Choisissez un jour');
      await page.getByRole('button', { name: day }).click();
      await page.getByRole('button', { name: 'Après le travail' }).click();
      await page.getByLabel(/Mon Plan B/).fill('Une marche');
      await page.getByText('Durée, distance, type, avec qui (facultatif)').click();
      await expect(page.getByRole('button', { name: 'Sortie longue' })).toHaveAttribute(
        'aria-pressed',
        'false',
      );
      await page.getByRole('button', { name: 'Sortie longue' }).click();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.getByRole('button', { name: 'Enregistrer ce créneau' }).click();
      await expect(
        page.getByRole('button', { name: new RegExp(`Course ${day}.*Sortie longue`) }),
      ).toBeVisible();
    }

    await page.goto('/semaine');
    await page.getByRole('button', { name: 'Semaine suivante' }).click();
    const sessions = page.getByRole('link', { name: /Course Après le travail/ });
    await expect(sessions).toHaveCount(2);

    await page.getByRole('button', { name: 'Adapter ma semaine' }).click();
    await page.getByRole('button', { name: '1', exact: true }).click();
    await expect(page.getByText('Semaine allégée : 1 séance')).toBeVisible();
    await expect(sessions).toHaveCount(2);
    await page.getByRole('button', { name: 'Adapter ma semaine' }).click();
    await page.getByRole('button', { name: /Garder la semaine prévue/ }).click();
    await expect(page.getByText(/Semaine allégée/)).toHaveCount(0);

    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    // Retirer un créneau retire aussi ses séances à venir que personne n'a touchées.
    await page.getByRole('link', { name: 'Ma semaine-type' }).click();
    for (const day of ['Mardi', 'Vendredi']) {
      await page.getByRole('button', { name: new RegExp(`Course ${day}`) }).click();
      const removed = page.waitForResponse((response) =>
        response.url().includes('delete_my_routine_slot'),
      );
      await page.getByRole('button', { name: 'Retirer ce créneau' }).click();
      await page.mouse.move(0, 0);
      expect((await removed).ok()).toBe(true);
    }
    await page.goto('/semaine');
    await page.getByRole('button', { name: 'Semaine suivante' }).click();
    await expect(page.getByText('Aucune séance prévue ou réalisée cette semaine.')).toBeVisible();
  });

  test('propose de garder un peu plus dans la semaine-type après « J’ai fait plus »', async ({
    page,
  }) => {
    test.slow(); // Un délai d’annulation de cinq secondes.
    await page.goto('/connexion');
    await page.getByLabel('Adresse e-mail').fill('ptest05@myrte.local');
    await page.getByLabel('Mot de passe').fill(password!);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).not.toHaveURL(/\/connexion$/);

    await page.goto('/semaine');
    await page.getByRole('link', { name: /semaine-type/i }).click();
    await page.getByRole('button', { name: 'Course', exact: true }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();
    await page
      .getByRole('button', { name: /^(Course|Ajouter un créneau)$/ })
      .first()
      .click();
    await page.getByLabel('Activité').selectOption({ label: 'Course' });
    await page.getByRole('button', { name: 'Mercredi' }).click();
    await page.getByRole('button', { name: 'Après le travail' }).click();
    await page.getByText('Durée, distance, type, avec qui (facultatif)').click();
    await page.getByLabel(/^Durée/).fill('33');
    await page.getByRole('button', { name: 'Enregistrer ce créneau' }).click();
    await expect(page.getByRole('button', { name: /Course Mercredi.*33 min/ })).toBeVisible();

    await page.goto('/semaine');
    await page.getByRole('button', { name: 'Semaine suivante' }).click();
    await page
      .getByRole('link', { name: /Course Après le travail/ })
      .first()
      .click();
    await page.getByLabel(/J’ai fait plus/).check();
    await page.getByLabel('Durée réelle (min)').fill('48');
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Passer à 48 min les prochaines semaines ?' }),
    ).toBeVisible();
    await settle(page);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.getByRole('button', { name: 'Mettre à jour' }).click();
    await expect(page.getByText('Semaine-type mise à jour : 48 min.')).toBeVisible();

    await page.goto('/semaine');
    await page.getByRole('link', { name: 'Ma semaine-type' }).click();
    await page.getByRole('button', { name: /Course Mercredi.*48 min/ }).click();
    const removed = page.waitForResponse((response) =>
      response.url().includes('delete_my_routine_slot'),
    );
    await page.getByRole('button', { name: 'Retirer ce créneau' }).click();
    await page.mouse.move(0, 0);
    expect((await removed).ok()).toBe(true);
  });
});
