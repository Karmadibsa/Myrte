import { expect, test, type Page } from '@playwright/test';

const password = process.env.MYRTE_E2E_PASSWORD;
const authorEmail = 'ptest04@myrte.local';
const friendEmail = 'ptest05@myrte.local';

async function login(page: Page, email: string) {
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe').fill(password!);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).not.toHaveURL(/\/connexion$/);
}

async function logout(page: Page) {
  await page.goto('/reglages');
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL(/\/connexion$/);
}

test.describe('fil du Cercle', () => {
  test.skip(!password, 'MYRTE_E2E_PASSWORD is required');

  test('a friend comments privately under a post, only the author can read it', async ({
    page,
  }) => {
    const text = `Sortie e2e ${Date.now()}`;

    await login(page, authorEmail);
    await page.goto('/cercle/fil');
    // Bloc encore vide : choisir une photo à la souris ne doit pas le refermer avant le clic.
    await page.getByLabel('Partager quelque chose').focus();
    const chooser = page.waitForEvent('filechooser');
    await page.getByText('Ajouter une photo', { exact: true }).click();
    await chooser;
    await page.getByLabel('Partager quelque chose').fill(text);
    await page.getByRole('button', { name: 'Publier' }).first().click();
    const post = page.getByRole('article').filter({ hasText: text });
    await expect(post).toBeVisible();
    await logout(page);

    await login(page, friendEmail);
    await page.goto('/cercle/fil');
    const friendView = page.getByRole('article').filter({ hasText: text });
    await expect(friendView).toBeVisible();
    await friendView.getByRole('button', { name: /Commenter|Commentaires/ }).click();
    await friendView.getByLabel('Votre commentaire').fill('Mot privé e2e');
    await friendView.getByLabel(/Visible uniquement par/).check();
    await friendView.getByRole('button', { name: 'Publier' }).click();
    await expect(friendView.getByText('Visible uniquement par l’auteur')).toBeVisible();
    await logout(page);

    await login(page, authorEmail);
    await page.goto('/cercle/fil');
    const ownView = page.getByRole('article').filter({ hasText: text });
    await ownView.getByRole('button', { name: /Commentaires/ }).click();
    await expect(ownView.getByText('Mot privé e2e')).toBeVisible();

    // Nettoyage : suppression en un clic, avec « Annuler » pendant 5 s.
    await ownView.getByRole('button', { name: 'Modifier la publication' }).click();
    await ownView.getByRole('button', { name: 'Supprimer la publication' }).click();
    await expect(page.getByRole('button', { name: 'Annuler' })).toBeVisible();
  });

  test('the author corrects a post and a comment', async ({ page }) => {
    const text = `Fil e2e ${Date.now()}`;
    await login(page, authorEmail);
    await page.goto('/cercle/fil');
    await page.getByLabel('Partager quelque chose').fill(`${text} fautte`);
    await page.getByRole('button', { name: 'Publier' }).first().click();
    const post = page.getByRole('article').filter({ hasText: text });
    await post.getByRole('button', { name: 'Modifier la publication' }).click();

    // Pas depuis l'article : il est retrouvé par son texte, que l'on efface.
    const editor = page.getByRole('form', { name: 'Modifier la publication' });
    await expect(editor.getByLabel('Texte')).toBeFocused();
    await editor.getByLabel('Texte').fill('');
    await expect(editor.getByRole('button', { name: 'Enregistrer' })).toBeDisabled();
    await editor.getByLabel('Texte').fill(`${text} corrigé`);
    await editor.getByLabel('Visible par').selectOption('private');
    await editor.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(post.getByText(`${text} corrigé`)).toBeVisible();
    await expect(post.getByText(/modifié · Moi seul·e/)).toBeVisible();

    await post.getByRole('button', { name: 'Commenter' }).click();
    await post.getByLabel('Votre commentaire', { exact: true }).fill('Bravvo');
    await post.getByRole('button', { name: 'Publier' }).click();
    await expect(post.getByText('Bravvo')).toBeVisible();
    await post.getByRole('button', { name: 'Modifier', exact: true }).click();
    await post.getByLabel('Votre commentaire à modifier').fill('Bravo');
    await post.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(post.getByText('Bravo', { exact: true })).toBeVisible();

    await post.getByRole('button', { name: 'Modifier la publication' }).click();
    await post.getByRole('button', { name: 'Supprimer la publication' }).click();
    await expect(post).toHaveCount(0);
  });

  test('close friends need both agreements, then a friend reacts to a post', async ({
    browser,
    page,
    baseURL,
  }) => {
    const relation = '/cercle/40000000-0000-4000-8000-000000000001';
    await login(page, authorEmail);
    await page.goto(relation);
    // Repartir de simples amis, quel que soit l'état laissé par un autre essai.
    const reset = page.getByRole('button', {
      name: /^(Redevenir simples amis|Retirer ma demande)$/,
    });
    const ask = page.getByRole('button', { name: 'Envoyer la demande' });
    await expect(reset.or(ask)).toBeVisible();
    if (await reset.isVisible()) await reset.click();
    await ask.click();
    await expect(page.getByRole('heading', { name: 'Demande envoyée' })).toBeVisible();

    const text = `Réaction e2e ${Date.now()}`;
    await page.goto('/cercle/fil');
    await page.getByLabel('Partager quelque chose').fill(text);
    await page.getByLabel('Visible par').first().selectOption('close_friends');
    await page.getByRole('button', { name: 'Publier' }).first().click();
    const own = page.getByRole('article').filter({ hasText: text });
    await expect(own).toBeVisible();

    const friendContext = await browser.newContext(baseURL ? { baseURL } : {});
    const friend = await friendContext.newPage();
    await login(friend, friendEmail);
    await friend.goto('/cercle/fil');
    await expect(friend.getByRole('heading', { name: 'Fil, défis et sorties' })).toBeVisible();
    await expect(friend.getByRole('article').filter({ hasText: text })).toHaveCount(0);
    await friend.goto('/cercle');
    await friend.getByRole('button', { name: 'Accepter' }).click();
    await expect(friend.getByText('êtes amis proches.')).toBeVisible();

    await friend.goto('/cercle/fil');
    const seen = friend.getByRole('article').filter({ hasText: text });
    await seen.getByRole('button', { name: 'Réagir' }).click();
    const saved = friend.waitForResponse((r) => r.url().endsWith('/rpc/react_to_post'));
    await seen.getByRole('button', { name: 'Ça me motive' }).click();
    expect((await saved).ok()).toBe(true);
    await expect(seen.getByRole('button', { name: /Ça me motive/, pressed: true })).toBeVisible();
    await friendContext.close();

    await page.reload();
    await expect(own.getByRole('list', { name: 'Réactions reçues' })).toContainText(
      'Ça me motive 1',
    );
  });

  test('outings are searched by city and radius, with no location prompt', async ({ page }) => {
    await login(page, authorEmail);
    await page.goto('/cercle/fil');
    await page.getByRole('radio', { name: 'Sorties' }).click();
    await expect(page.getByText('Aucune position n’est utilisée')).toBeVisible();
    await page.getByLabel('Rayon').selectOption('100');
    await page.getByLabel('Ville').first().fill('luneville');
    await page
      .getByRole('option', { name: /Lunéville/ })
      .first()
      .click();
    await expect(page.getByLabel('Ville').first()).toHaveValue('Lunéville');
    await expect(page.getByLabel('Rayon')).toHaveValue('100');
  });

  test('« Je participe » ajoute la sortie à la semaine-type, puis la retire', async ({ page }) => {
    await login(page, authorEmail);
    let joined = false;
    await page.route('**/rpc/search_outings', (route) =>
      route.fulfill({
        json: [
          {
            id: 'o',
            title: 'Footing du midi',
            commune_id: '54395',
            commune_name: 'Nancy',
            distance_km: 0,
            weekday: 3,
            start_time: '18:30',
            activity_key: 'running',
            activity_label: 'Course',
            duration_minutes: 45,
            route_km: 7,
            is_public: true,
            organizer_display: 'Prisca M.',
            is_mine: false,
            participants_count: 1,
            joined,
          },
        ],
      }),
    );
    await page.route('**/rpc/join_outing', (route) => {
      joined = true;
      return route.fulfill({ json: true });
    });
    await page.route('**/rpc/leave_outing', (route) => {
      joined = false;
      return route.fulfill({ json: true });
    });
    await page.goto('/cercle/fil');
    await page.getByRole('radio', { name: 'Sorties' }).click();
    const join = page.getByRole('button', { name: 'Je participe : Footing du midi' });
    await join.click();
    await expect(page.getByText(/est dans votre semaine-type, chaque mercredi à/)).toBeVisible();
    await expect(join).toHaveAttribute('aria-pressed', 'true');
    await join.click();
    await expect(page.getByText('Vous ne participez plus à « Footing du midi ».')).toBeVisible();
    await expect(join).toHaveAttribute('aria-pressed', 'false');
  });
});
