/* Version test (?v=public) : prénoms du « Cercle d'Axel ».
   Décision d'Axel (18 décembre 2026) : les vrais prénoms de ses proches restent affichés, y compris
   dans la version destinée aux testeurs extérieurs (`FICTION_ENABLED = false`).
   Le remplacement par des prénoms fictifs reste disponible : passer `FICTION_ENABLED` à `true`
   suffit à le réactiver sur la vitrine et dans les missions. Les prénoms des écrans de l'application
   viennent de son mode démo (apps/web/src/demo/), qui ne passe pas par ici. Le responsable de traitement nommé
   dans les mentions RGPD reste réel dans tous les cas (obligation légale). */

export const FICTION_ENABLED = false;

export const FICTION_NAMES: Readonly<Record<string, string>> = {
  Axel: 'Léo',
  Momper: 'Garnier',
  Prisca: 'Inès',
  Marie: 'Clara',
  William: 'Hugo',
  Samuel: 'Nathan',
  Vincent: 'Julien',
  Gérôme: 'Bastien',
  Matis: 'Lucas',
  Florian: 'Romain',
  Océane: 'Léa',
  Mathieu: 'Antoine',
  Maëllia: 'Zoé',
  Stéphane: 'Karim',
  Thomas: 'Adrien',
  Maxime: 'Paul',
  Blablarun: 'Run Club',
  'Lun&Run': 'Run&Co',
};

const PATTERN = new RegExp(
  `(?<![\\p{L}])(${Object.keys(FICTION_NAMES).join('|')})(?![\\p{L}])`,
  'gu',
);

/** Remplace les prénoms réels par leurs équivalents fictifs, quel que soit l'interrupteur. */
export function replaceNames(text: string): string {
  return text.replace(PATTERN, (m) => FICTION_NAMES[m] ?? m);
}

/** Prénoms affichés dans la version test : inchangés tant que `FICTION_ENABLED` est faux. */
export function fictionText(text: string): string {
  return FICTION_ENABLED ? replaceNames(text) : text;
}

/** Remplace les prénoms réels dans toute une structure de données (copie profonde). */
export function fictionalize<T>(value: T): T {
  if (!FICTION_ENABLED) return value;
  return JSON.parse(replaceNames(JSON.stringify(value))) as T;
}
