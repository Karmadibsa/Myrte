import type { FeedbackKind, FeedbackSeverity } from '@myrte/database';

export const WEB_FEEDBACK_CATEGORIES = [
  'Aujourd’hui et Plan B',
  'Bilan et suivi des activités',
  'Cercle et partages',
  'Compte et confidentialité',
  'Mobile et lisibilité',
  'Autre',
] as const;

/** Zone la plus probable d'après l'écran où se trouve la personne. */
export function guessFeedbackCategory(routePath: string): (typeof WEB_FEEDBACK_CATEGORIES)[number] {
  const [today, tracking, circle, account, , other] = WEB_FEEDBACK_CATEGORIES;
  const starts = (...prefixes: string[]) => prefixes.some((p) => routePath.startsWith(p));
  if (starts('/accueil', '/semaine', '/seances')) return today;
  if (starts('/suivi')) return tracking;
  if (starts('/cercle', '/objectifs')) return circle;
  if (starts('/reglages', '/profil', '/parametres', '/etude', '/onboarding', '/bienvenue'))
    return account;
  return other;
}

/** Retire requête, ancre et identifiants : seul l'écran (ex. /seances/:id) est transmis. */
export function sanitizeRoutePath(routePath: string): string {
  const path = routePath.split(/[?#]/)[0] ?? '';
  return (
    path
      .split('/')
      .map((segment) =>
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment) ||
        /^[0-9a-f]{24,}$/i.test(segment)
          ? ':id'
          : segment,
      )
      .join('/') || '/'
  );
}

export const WEB_FEEDBACK_SEVERITIES: ReadonlyArray<{
  value: FeedbackSeverity;
  label: string;
}> = [
  { value: 'blocking', label: 'Bloquant' },
  { value: 'annoying', label: 'Gênant' },
  { value: 'minor', label: 'Mineur' },
  { value: 'suggestion', label: 'Idée / amélioration' },
];

export interface WebFeedbackDraft {
  kind: FeedbackKind;
  routePath: string;
  category: string;
  severity: FeedbackSeverity;
  summary: string;
}

const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const FR_PHONE_RE = /(?:\+33|0)[1-9](?:[\s.-]?\d{2}){4}/;
const SECRET_PARAM_RE = /(?:access_token|refresh_token|apikey|token)=/i;

/** Returns non-blocking warnings if a tester accidentally pasted personal identifiers or tokens. */
export function detectFeedbackPiiWarnings(text: string): string[] {
  const warnings: string[] = [];
  if (EMAIL_RE.test(text)) {
    warnings.push(
      'Ce message semble contenir une adresse e-mail : évitez les données personnelles.',
    );
  }
  if (FR_PHONE_RE.test(text)) {
    warnings.push('Ce message semble contenir un numéro de téléphone.');
  }
  if (SECRET_PARAM_RE.test(text)) {
    warnings.push('Ce lien semble contenir un jeton d’authentification : ne le partagez pas.');
  }
  return warnings;
}

/** Validates a feedback draft before RPC submission. Returns a French error or null. */
export function validateFeedbackDraft(draft: WebFeedbackDraft): string | null {
  if (!draft.category.trim()) {
    return 'Choisissez une catégorie pour situer votre retour.';
  }
  const len = draft.summary.trim().length;
  if (len < 3) {
    return 'Décrivez votre retour en quelques mots (au moins 3 caractères).';
  }
  if (len > 1000) {
    return 'Votre description dépasse 1000 caractères.';
  }
  return null;
}

export const FEEDBACK_SUMMARY_MAX = 1000;
export const FEEDBACK_TITLE_MAX = 80;
export const FEEDBACK_STEPS_MAX = 300;
const STEPS_LABEL = 'Comment reproduire : ';

/**
 * Le titre ouvre le résumé et les étapes le ferment : l'admin lit tout sans changer de liste.
 * Rien n'est coupé en silence : un texte trop long revient en erreur avant l'aperçu.
 */
export function composeFeedbackSummary(title: string, message: string, steps = ''): string {
  const detail = steps.trim();
  return `${title.trim()} — ${message.trim()}${detail ? `\n${STEPS_LABEL}${detail}` : ''}`;
}
