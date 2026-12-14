/* Version test (?v=public) : aucune vraie personne à l'écran.
   Le jeu « Le Cercle d'Axel » reprend des prénoms de proches réels ; pour les testeurs extérieurs,
   chaque prénom, nom et groupe est remplacé par un équivalent fictif. Le responsable de traitement
   nommé dans les mentions RGPD, lui, reste réel (obligation légale) et n'est pas transformé ici. */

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

/** Remplace les prénoms réels dans un texte. */
export function fictionText(text: string): string {
  return text.replace(PATTERN, (m) => FICTION_NAMES[m] ?? m);
}

/** Remplace les prénoms réels dans toute une structure de données (copie profonde). */
export function fictionalize<T>(value: T): T {
  return JSON.parse(fictionText(JSON.stringify(value))) as T;
}
