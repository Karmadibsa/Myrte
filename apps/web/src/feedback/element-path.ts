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

/** Nom d'un élément d'interface : jamais la valeur saisie dans un champ. */
function elementName(el: Element): string {
  const aria = el.getAttribute('aria-label');
  if (aria) return clip(aria);
  if (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement
  ) {
    const id = el.id;
    const label = id
      ? document.querySelector(`label[for="${CSS.escape(id)}"]`)
      : el.closest('label');
    return clip(label?.textContent ?? 'Champ');
  }
  return clip(el.textContent ?? '') || 'Élément';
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
    zone = clip(zoneEl.getAttribute('aria-label') ?? heading?.textContent ?? 'Page');
  }
  return `${screenLabel(routePath)} → ${zone} → ${element}`;
}
