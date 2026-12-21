import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { DEFAUTS_CONNUS } from './defauts-connus';
import { PRIVES, PUBLICS } from './ecrans';
import {
  adresse,
  ciblesPetites,
  debordements,
  emojis,
  focusInvisible,
  preparer,
  pret,
  sauts,
  SESSION,
} from './outils';

/** Seuil « bon » des Web Vitals. Signalé sans bloquer : la valeur dépend de l'ordre d'arrivée des réponses. */
const SAUT_SIGNALE = 0.1;

const FORMATS = [
  { nom: 'téléphone', fichier: 'telephone', width: 390, height: 844, tactile: true },
  { nom: 'ordinateur', fichier: 'ordinateur', width: 1280, height: 800, tactile: false },
] as const;

const tous = [
  ...PUBLICS.map((ecran) => ({ ecran, prive: false })),
  ...PRIVES.map((ecran) => ({ ecran, prive: true })),
];

for (const { ecran, prive } of tous)
  for (const format of FORMATS)
    test(`${ecran} sur ${format.nom}`, async ({ browser }, info) => {
      const context = await browser.newContext({
        viewport: { width: format.width, height: format.height },
        isMobile: format.tactile,
        hasTouch: format.tactile,
        reducedMotion: 'reduce',
        colorScheme: 'light',
        ...(prive ? { storageState: SESSION } : {}),
      });
      const page = await context.newPage();
      const erreurs = await preparer(page);
      const defauts: string[] = [];

      await page.goto(adresse(ecran));
      await pret(page);
      // Sans ce contrôle, un écran privé redirigé vers la connexion passerait pour bon.
      expect(new URL(page.url()).pathname, 'écran redirigé').toBe(adresse(ecran));

      const mouvements = await sauts(page);
      const saut = mouvements.reduce((total, m) => total + m.valeur, 0);
      if (saut > SAUT_SIGNALE) {
        const pire = mouvements.reduce((a, b) => (b.valeur > a.valeur ? b : a));
        info.annotations.push({
          type: 'à améliorer',
          description: `la page saute au chargement (CLS ${saut.toFixed(2)}, ${pire.ou})`,
        });
      }

      for (const theme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: theme });
        // Le thème s'applique après coup : sans attendre, on mesurerait un mélange des deux.
        await page.locator(`html[data-theme="${theme}"]`).waitFor();
        await pret(page);
        const nom = theme === 'light' ? 'clair' : 'sombre';
        const { violations } = await new AxeBuilder({ page })
          .options({ rules: { 'target-size': { enabled: true } } })
          .analyze();
        for (const v of violations)
          for (const n of v.nodes)
            defauts.push(`${v.id} (${nom}) ${n.target.join(' ')} : ${n.failureSummary}`);
        await page.screenshot({
          path: `reports/qualite/captures/${ecran.slice(1).replace(/[/:]+/g, '-')}_${format.fichier}_${nom}.jpg`,
          type: 'jpeg',
          quality: 75,
          fullPage: true,
        });
      }

      for (const e of await emojis(page)) defauts.push(`émoji dans le texte : ${e}`);
      for (const d of await debordements(page)) defauts.push(`${format.width} px : ${d}`);

      if (format.tactile) {
        for (const c of await ciblesPetites(page))
          defauts.push(`zone à toucher trop petite (${c.largeur}×${c.hauteur} px) : ${c.nom}`);
        // 320 px : petit téléphone, ou ordinateur zoomé à 400 % (WCAG 1.4.10).
        await page.setViewportSize({ width: 320, height: 640 });
        for (const d of await debordements(page)) defauts.push(`320 px : ${d}`);
      } else {
        for (const f of await focusInvisible(page)) defauts.push(`focus clavier invisible : ${f}`);
      }
      defauts.push(...erreurs);
      await context.close();

      const connus = DEFAUTS_CONNUS.filter((d) => d.ecran === ecran);
      for (const c of connus)
        if (defauts.some((d) => c.motif.test(d)))
          info.annotations.push({ type: 'défaut connu', description: c.raison });
      expect(
        defauts.filter((d) => !connus.some((c) => c.motif.test(d))),
        'défauts nouveaux (voir docs/development/QUALITE-INTERFACE.md)',
      ).toEqual([]);
    });
