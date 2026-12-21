import type { Page } from '@playwright/test';

export const SESSION = 'test-results/.qualite-session.json';
const SEANCE = '20000000-0000-4000-8000-000000000001';
export const adresse = (ecran: string): string => ecran.replace(':sessionId', SEANCE);

/** Prépare la page avant toute navigation : appli « installée », mesure des sauts de mise en page. */
export async function preparer(page: Page): Promise<string[]> {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { get: () => true });
    const w = window as Window & { __sauts?: { valeur: number; ou: string }[] };
    w.__sauts = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as (PerformanceEntry & {
        value: number;
        hadRecentInput: boolean;
        sources: { node?: Node | null }[];
      })[]) {
        if (e.hadRecentInput) continue;
        const n = e.sources[0]?.node;
        const ou = n instanceof Element ? `${n.tagName.toLowerCase()}.${n.className}` : '?';
        w.__sauts!.push({ valeur: e.value, ou });
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  // Compteur d'installation : absent de la base locale allégée, et rien ne doit être écrit ici.
  await page.route('**/functions/v1/install-event', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }),
  );
  const erreurs: string[] = [];
  page.on('pageerror', (e) => erreurs.push(`exception : ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') erreurs.push(`console : ${m.text()}`);
  });
  return erreurs;
}

/** L'écran est prêt : titre affiché, plus de chargement en cours, animations d'entrée finies. */
export async function pret(page: Page): Promise<void> {
  await page.getByRole('heading', { level: 1 }).first().waitFor();
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(() => !document.querySelector('main [aria-busy="true"]'));
  await page.evaluate(async () => {
    await document.fonts.ready;
    // Deux images : les transitions de couleur éventuelles ont alors démarré et sont attendues ici.
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    await Promise.all(
      document
        .getAnimations()
        .filter(
          (a) => a.timeline === document.timeline && a.effect?.getTiming().iterations !== Infinity,
        )
        .map((a) => a.finished.catch(() => undefined)),
    );
  });
}

/** Ce qui sort de l'écran sur les côtés (les bandes qui défilent dans leur propre bloc sont permises). */
export const debordements = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const large = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth <= large + 1) return [];
    const out = [`page : ${document.documentElement.scrollWidth - large}px de trop`];
    for (const e of document.querySelectorAll<HTMLElement>('body *')) {
      const r = e.getBoundingClientRect();
      if (r.width && r.right > large + 1) out.push(`${e.tagName.toLowerCase()}.${e.className}`);
      if (out.length > 5) break;
    }
    return out;
  });

/** Émojis dans le texte affiché ou lu par les lecteurs d'écran : la règle est icône SVG + libellé. */
export const emojis = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const motif = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/u;
    const out: string[] = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode())
      if (motif.test(n.textContent ?? '')) out.push(n.textContent!.trim());
    for (const e of document.querySelectorAll('[aria-label],[title],[alt],[placeholder]'))
      for (const a of ['aria-label', 'title', 'alt', 'placeholder'])
        if (motif.test(e.getAttribute(a) ?? '')) out.push(`${a} : ${e.getAttribute(a)}`);
    return out;
  });

export type Cible = { nom: string; largeur: number; hauteur: number };

/** Zones à toucher de moins de 44 px. Un lien au milieu d'une phrase est exclu (exception WCAG). */
export const ciblesPetites = (page: Page): Promise<Cible[]> =>
  page.evaluate(() => {
    const out: { nom: string; largeur: number; hauteur: number }[] = [];
    const sel =
      'a[href],button,select,textarea,input:not([type=hidden]),summary,[role=button],[role=tab],[role=switch],[role=checkbox],[role=radio]';
    for (const e of document.querySelectorAll<HTMLElement>(sel)) {
      if (e.closest('.skip-link,[inert],[aria-hidden=true]')) continue;
      if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (e.tagName === 'A' && getComputedStyle(e).display === 'inline') {
        const autour = e.parentElement?.textContent?.trim() ?? '';
        if (autour.length > (e.textContent?.trim().length ?? 0) + 3) continue;
      }
      // Une case à cocher se touche aussi par son libellé.
      const zones = [e, ...((e as HTMLInputElement).labels ?? [])];
      const boites = zones.map((z) => z.getBoundingClientRect());
      const largeur = Math.max(...boites.map((b) => b.width));
      const hauteur = Math.max(...boites.map((b) => b.height));
      if (largeur < 1 || hauteur < 1) continue;
      if (largeur >= 43.5 && hauteur >= 43.5) continue;
      const nom = (e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 40);
      out.push({
        nom: `${e.tagName.toLowerCase()}${e.className ? '.' + String(e.className).split(' ')[0] : ''} « ${nom} »`,
        largeur: Math.round(largeur),
        hauteur: Math.round(hauteur),
      });
    }
    return out;
  });

export const sauts = (page: Page) =>
  page.evaluate(() => (window as Window & { __sauts?: { valeur: number; ou: string }[] }).__sauts!);

/** Parcourt l'écran avec Tab et rend les éléments dont le focus ne se voit pas. */
export async function focusInvisible(page: Page, touches = 25): Promise<string[]> {
  const out = new Set<string>();
  for (let i = 0; i < touches; i++) {
    await page.keyboard.press('Tab');
    const r = await page.evaluate(() => {
      const e = document.activeElement as HTMLElement | null;
      if (!e || e === document.body) return null;
      const lire = (x: Element) => {
        const s = getComputedStyle(x);
        const avant = getComputedStyle(x, '::before');
        return [
          s.outlineStyle,
          s.outlineWidth,
          s.boxShadow,
          s.borderColor,
          s.backgroundColor,
          avant.opacity,
          avant.backgroundColor,
        ].join();
      };
      // Le repère peut être porté par l'élément, son libellé ou la ligne de champ qui l'entoure.
      const blocs: Element[] = [e, ...((e as HTMLInputElement).labels ?? [])];
      if (e.nextElementSibling) blocs.push(e.nextElementSibling);
      for (let p = e.parentElement, k = 0; p && k < 4; p = p.parentElement, k++) blocs.push(p);
      const avec = blocs.map(lire);
      e.blur();
      const sans = blocs.map(lire);
      e.focus({ preventScroll: true });
      return {
        nom: `${e.tagName.toLowerCase()} « ${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 40)} »`,
        visible: avec.some((v, k) => v !== sans[k]),
      };
    });
    if (r && !r.visible) out.add(r.nom);
  }
  return [...out];
}
