import type {
  AdminH1Category,
  AdminH1Classification,
  AdminH2Mechanisms,
  AdminStudyFunnel,
} from '@myrte/database';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseFunnel(value: unknown): AdminStudyFunnel {
  if (!isObject(value) || !Array.isArray(value.steps) || typeof value.enrolled !== 'number') {
    throw new Error('admin_funnel_payload_invalid');
  }
  return value as unknown as AdminStudyFunnel;
}

export function parseH1(value: unknown): AdminH1Classification {
  if (
    !isObject(value) ||
    !isObject(value.counts) ||
    !Array.isArray(value.participants) ||
    typeof value.verdict !== 'string'
  ) {
    throw new Error('admin_h1_payload_invalid');
  }
  return value as unknown as AdminH1Classification;
}

export function parseH2(value: unknown): AdminH2Mechanisms {
  if (!isObject(value) || !Array.isArray(value.mechanisms) || !isObject(value.support_24h_link)) {
    throw new Error('admin_h2_payload_invalid');
  }
  return value as unknown as AdminH2Mechanisms;
}

export const H1_CATEGORY_LABEL: Record<AdminH1Category, string> = {
  favorable: 'Cas favorable',
  unfavorable: 'Cas défavorable',
  mixed: 'Cas mixte',
  not_evaluable: 'Non évaluable',
  pending: 'En cours',
};

export const H1_VERDICT_LABEL: Record<AdminH1Classification['verdict'], string> = {
  supported: 'H1 soutenue',
  not_supported: 'H1 non soutenue',
  insufficient: 'Pas encore assez de cas pour conclure',
};

/** Seuil de H1 : au moins 5 personnes évaluables pour conclure (CDC §7.2). */
export const H1_REQUIRED = 5;

/** Lecture du verdict : ce qui est atteint, ce qu'il faudrait, et si cela peut encore bouger. */
export function h1Reading(h1: Pick<AdminH1Classification, 'counts' | 'evaluable'>) {
  const { favorable, pending } = h1.counts;
  return {
    favorable,
    evaluable: h1.evaluable,
    /** Plus de la moitié des cas évaluables. */
    majority: Math.floor(h1.evaluable / 2) + 1,
    missingCases: Math.max(0, H1_REQUIRED - h1.evaluable),
    pending,
    provisional: pending > 0,
  };
}

/** Couleur de chaque catégorie, doublée partout de son libellé. */
export const H1_CATEGORY_TONE = {
  favorable: 'done',
  mixed: 'adapted',
  unfavorable: 'cancelled',
  not_evaluable: 'rest',
  pending: 'rest',
} as const satisfies Record<AdminH1Category, string>;

/** Ordre de lecture : les cas qui comptent dans H1 d'abord. */
export const H1_CATEGORY_ORDER: readonly AdminH1Category[] = [
  'favorable',
  'mixed',
  'unfavorable',
  'not_evaluable',
  'pending',
];

type H1Participant = AdminH1Classification['participants'][number];

/** Phrase lisible qui explique pourquoi une personne est classée ainsi. */
export function h1ReasonFr(p: H1Participant): string {
  const unforeseen = p.unforeseen ? 'Imprévu rencontré' : 'Aucun imprévu';
  const adjust = p.adjustment_traced ? 'ajustement tracé' : 'aucun ajustement tracé';
  const facts = `${unforeseen}, ${adjust}`;
  switch (p.category) {
    case 'pending':
      return 'Le bilan J28 n’est pas encore dû.';
    case 'not_evaluable':
      return p.unforeseen ? 'Arrêt avant le bilan final.' : 'Aucun imprévu en 28 jours.';
    case 'favorable':
    case 'unfavorable':
      return `${facts}.`;
    case 'mixed':
      return p.d2 === 'none' && p.adjustment_traced
        ? 'Divergence : l’appli a tracé un ajustement, la personne déclare aucun imprévu.'
        : `${facts}, critères partagés ou incomplets.`;
  }
}

/** États finaux d'une séance liée à un coup de mou (valeurs de la base). */
export const SESSION_STATE_LABEL: Record<string, string> = {
  completed_as_planned: 'Faite comme prévu',
  completed_plus: 'Fait +',
  completed_adapted: 'Adaptée',
  rest_decision: 'Repos choisi',
  cancelled: 'Annulée',
  no_result: 'Sans résultat saisi',
};
