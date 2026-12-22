import { expect, test, type Page } from '@playwright/test';
import { openAddFriend } from './circle-helpers';

const password = process.env.MYRTE_E2E_PASSWORD;

async function login(page: Page, email: string) {
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe').fill(password!);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/accueil$/);
}

const circle = {
  support: [{ id: '90000000-0000-4000-8000-000000000001', name: 'Prisca M.' }],
  words: [{ name: 'Prisca M.', label: 'Bravo' }],
  active: [{ user_id: 'x', name: 'Prisca M.', activity_label: 'Course' }],
  cancelled_outings: [{ id: 'o', title: 'Footing du midi', weekday: 3, start_time: '18:30' }],
  new_comments: 2,
  new_reactions: 0,
  requests: 0,
};

test.describe('le Cercle sur l’accueil', () => {
  test.skip(!password, 'MYRTE_E2E_PASSWORD is required');

  test('un Coup de mou se répond en un geste et l’accueil ne relit pas en boucle', async ({
    page,
  }) => {
    let reads = 0;
    const answers: unknown[] = [];
    await page.route('**/rpc/get_home_circle', async (route) => {
      reads += 1;
      await route.fulfill({ json: circle });
    });
    await page.route('**/rpc/respond_support_request', async (route) => {
      answers.push(route.request().postDataJSON());
      await route.fulfill({ json: {} });
    });
    await page.route('**/rpc/leave_outing', (route) => route.fulfill({ json: true }));
    await login(page, 'ptest04@myrte.local');

    await expect(page.getByRole('heading', { name: 'Prisca M. a un coup de mou' })).toBeVisible();
    await expect(page.getByText('Prisca M. : « Bravo »')).toBeVisible();
    // Une sortie annulée par son organisateur : le créneau ne part que si on le demande.
    const left = page.waitForRequest('**/rpc/leave_outing');
    await page.getByRole('button', { name: 'Garder', exact: true }).click();
    expect((await left).postDataJSON()).toEqual({ p_outing_id: 'o', p_keep_slot: true });
    await expect(page.getByRole('heading', { name: /est annulée$/ })).toHaveCount(0);
    await expect(page.getByText('Prisca M. a bougé aujourd’hui · Course')).toBeVisible();
    await expect(page.getByRole('link', { name: '2 nouveaux commentaires' })).toBeVisible();
    await page.getByRole('button', { name: 'Répondre à Prisca M.' }).click();
    await page.getByRole('button', { name: /^Je suis avec toi/ }).click();
    await expect(page.getByText('Message envoyé à Prisca M.')).toBeVisible();
    await expect(page.getByRole('heading', { name: /coup de mou$/ })).toHaveCount(0);
    expect(answers).toEqual([
      { p_support_request_id: circle.support[0]!.id, p_reaction_key: 'boost_with_you' },
    ]);
    expect(reads).toBeLessThanOrEqual(2);
  });

  test('l’accueil reste utilisable si le Cercle ne répond pas', async ({ page }) => {
    await page.route('**/rpc/get_home_circle', (route) => route.abort('failed'));
    await login(page, 'ptest04@myrte.local');
    await expect(
      page
        .getByRole('group', { name: /semaine/i })
        .or(page.locator('.ak-next'))
        .first(),
    ).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('une photo de profil s’ajoute puis se retire', async ({ page }) => {
    await login(page, 'ptest04@myrte.local');
    await page.goto('/profil');
    const field = page.getByRole('group', { name: /^Photo de profil/ });
    // PNG de 1 × 1 pixel, recadré et converti sur l'appareil.
    const image = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
      'base64',
    );
    await field.locator('input[type=file]').setInputFiles({
      name: 'photo.png',
      mimeType: 'image/png',
      buffer: image,
    });
    await expect(field.getByText('Photo enregistrée.')).toBeVisible();
    await page.reload();
    await expect(field.locator('img')).toHaveAttribute('src', /^data:image\/webp;base64,/);

    const removed = page.waitForResponse((r) => r.url().endsWith('/rpc/set_my_profile_photo'));
    await field.getByRole('button', { name: 'Retirer' }).click();
    await page.mouse.move(0, 0);
    expect((await removed).ok()).toBe(true);
    await expect(field.locator('img')).toHaveCount(0);
  });

  test('on ne trouve par son nom qu’une personne qui l’a accepté', async ({ page, browser }) => {
    const other = await browser.newContext();
    const theirs = await other.newPage();
    await login(theirs, 'ptest05@myrte.local');
    await theirs.goto('/parametres/confidentialite');
    await theirs.getByRole('tab', { name: 'Règles et blocages' }).click();
    const agree = theirs.getByRole('checkbox', { name: 'On peut me trouver par mon nom' });
    await expect(agree).toBeEnabled();
    // Un essai interrompu peut l'avoir laissé coché. Le défaut (rien) est vérifié en base (0150).
    if (await agree.isChecked()) {
      await agree.uncheck();
      await expect(theirs.getByText('Votre nom n’apparaît plus.')).toBeVisible();
    }
    const name = 'Inès Test';

    await login(page, 'ptest04@myrte.local');
    await page.goto('/cercle');
    await openAddFriend(page);
    const search = page.getByRole('searchbox', { name: 'Prénom ou nom' });
    await search.fill(name);
    await expect(page.getByText(/^Personne à ce nom/)).toBeVisible();

    await agree.check();
    await expect(theirs.getByText('On peut maintenant vous trouver par votre nom.')).toBeVisible();
    await search.fill('');
    await search.fill(name);
    const list = page.locator('.ak-find-list');
    await expect(list.getByText(name)).toBeVisible();

    await agree.uncheck();
    await expect(theirs.getByText('Votre nom n’apparaît plus.')).toBeVisible();
    await search.fill('');
    await search.fill(name);
    await expect(page.getByText(/^Personne à ce nom/)).toBeVisible();
    await other.close();
  });
});
