const SCREENS: ReadonlyArray<[string, string]> = [
  ['/accueil', 'Aujourd’hui'],
  ['/semaine', 'Ma semaine'],
  ['/seances', 'Séance'],
  ['/suivi/historique', 'Bilan · Historique'],
  ['/suivi/bilans', 'Bilan · Bilans'],
  ['/suivi/tendances', 'Bilan · Tendances'],
  ['/suivi', 'Bilan'],
  ['/cercle', 'Cercle'],
  ['/objectifs', 'Objectifs'],
  ['/etude', 'Étude'],
  ['/parametres', 'Profil · Réglages'],
  ['/profil', 'Profil'],
  ['/reglages', 'Profil'],
  ['/aide', 'Aide'],
];

export function screenLabel(routePath: string): string {
  return SCREENS.find(([prefix]) => routePath.startsWith(prefix))?.[1] ?? 'Écran';
}

const clip = (text: string, max = 40) => {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
};

/**
 * Nom d'un élément d'interface. Jamais la valeur saisie ni un texte rédigé par la personne :
 * seuls les libellés de structure (boutons, liens, titres, étiquettes de champ) sont repris, et
 * un titre ou un libellé propre au contenu (objectif, post, nom d'ami) est remplacé par son type.
 */
function elementName(el: Element): string {
  const tag = el.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') {
    const id = el.id;
    const label = id
      ? document.querySelector(`label[for="${CSS.escape(id)}"]`)
      : el.closest('label');
    return clip(label?.textContent ?? 'Champ');
  }
  if (el.closest('[data-user-content]')) return 'Contenu personnel';
  if (tag === 'button' || tag === 'summary' || el.getAttribute('role') === 'button') {
    return clip(el.getAttribute('aria-label') ?? el.textContent ?? '') || 'Bouton';
  }
  if (tag === 'a') return clip(el.textContent ?? '') || 'Lien';
  if (tag === 'label') return clip(el.textContent ?? '') || 'Étiquette';
  if (/^h[1-3]$/.test(tag)) return 'Titre';
  if (tag === 'img' || tag === 'svg') return 'Image';
  if (tag === 'table') return 'Tableau';
  if (tag === 'nav') return 'Navigation';
  return 'Élément';
}

/** « Écran → Zone → Élément » : contexte d'interface seul, sans donnée saisie. */
export function describeElement(target: Element, routePath: string): string {
  const interactive = target.closest(
    'button,a,[role="button"],h1,h2,h3,label,input,select,textarea,summary,nav,table,img,svg',
  );
  const element = interactive ? elementName(interactive) : 'Zone de texte';
  const zoneEl = (interactive ?? target).closest('section,nav,header,footer,form,details');
  let zone = 'Page';
  if (zoneEl) {
    const heading = zoneEl.querySelector('h1,h2,h3');
    zone = zoneEl.closest('[data-user-content]')
      ? 'Contenu personnel'
      : clip(zoneEl.getAttribute('aria-label') ?? heading?.textContent ?? 'Page');
  }
  return `${screenLabel(routePath)} → ${zone} → ${element}`;
}
