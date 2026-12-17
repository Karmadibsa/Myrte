import type { FeedbackKind, FeedbackSeverity } from '@myrte/database';

export const WEB_FEEDBACK_CATEGORIES = [
  'Plan B & Carte du jour',
  'Suivi & Sankey',
  'Cercle & partages',
  'Compte & confidentialité',
  'Mobile / lisibilité',
  'Autre',
] as const;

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
