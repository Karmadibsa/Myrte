/* Nomme un élément touché (écran, zone, élément) pour le journal des missions.
   Ne contient jamais ce que la personne a tapé. */

export interface Target {
  screen: string;
  zone: string;
  element: string;
}

const ACTION_SELECTOR =
  'button, a, summary, [role="button"], [role="tab"], [role="option"], [role="switch"]';
const HEADING_SELECTOR = 'h1, h2, h3';
const ZONE_SELECTOR =
  '[data-myrte-label], dialog, nav[aria-label], section[aria-label], [role="dialog"][aria-label]';

const clean = (text: string | null | undefined): string => (text ?? '').replace(/\s+/g, ' ').trim();

export interface DescribeOptions {
  /** Écran connu d'avance (application dans son cadre). */
  screen?: string;
  /** Textes tapés pendant la visite : un libellé qui les reprend n'est pas noté. */
  typed?: ReadonlySet<string>;
}

export function describe(el: Element, { screen, typed }: DescribeOptions = {}): Target {
  const inApp = screen !== undefined;
  const shownScreen =
    screen ??
    el.closest('[data-feedback-screen]')?.getAttribute('data-feedback-screen') ??
    'Application';
  const zoneEl = el.closest(ZONE_SELECTOR);
  const safe = (label: string): string =>
    typed && [...typed].some((value) => label.toLowerCase().includes(value))
      ? 'Élément créé par le testeur'
      : label;
  const zone = safe(
    clean(zoneEl?.getAttribute('data-myrte-label') ?? zoneEl?.getAttribute('aria-label')) ||
      'Écran',
  );
  const tag = el.tagName.toLowerCase();

  if (el.closest('[data-myrte-private]'))
    return { screen: shownScreen, zone, element: 'Zone privée' };

  if (tag === 'input' || tag === 'textarea' || tag === 'select') {
    const label = clean(
      el.getAttribute('data-myrte-label') ??
        el.closest('label')?.querySelector(':scope > span')?.textContent ??
        el.getAttribute('aria-label') ??
        (el.id
          ? el.ownerDocument.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.textContent
          : null),
    );
    return {
      screen: shownScreen,
      zone,
      element: `Champ « ${safe(label).slice(0, 50) || 'sans nom'} »`,
    };
  }

  /* Dans l'application, un titre peut reprendre un texte créé par la personne : on s'en tient
     aux boutons et aux liens. */
  const named = inApp ? ACTION_SELECTOR : `${ACTION_SELECTOR}, ${HEADING_SELECTOR}`;
  const own = el.closest(named) ?? el;
  const label =
    clean(
      own.getAttribute('data-myrte-label') ??
        own.getAttribute('aria-label') ??
        own.getAttribute('title'),
    ) || (own.matches(named) ? clean(own.textContent) : '');
  const element = safe(label).slice(0, 60) || (zone !== 'Écran' ? `${zone} (${tag})` : tag);
  return { screen: shownScreen, zone, element };
}
