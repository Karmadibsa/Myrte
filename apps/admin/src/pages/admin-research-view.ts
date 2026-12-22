import type {
  AdminH1Category,
  AdminH1Classification,
  AdminH1Reason,
  AdminH2Mechanism,
  AdminH2Mechanisms,
  AdminH2Reading,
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

export const H2_READING_LABEL: Record<AdminH2Reading, string> = {
  too_few: 'Moins de 3 avis',
  encouraging: 'Encourageant',
  not_encouraging: 'Pas encourageant',
};

/** Ce que devient la lecture sans les interactions du concepteur. */
export function withoutCreatorNote(
  m: Pick<
    AdminH2Mechanism,
    'effective' | 'effective_without_creator' | 'reading' | 'reading_without_creator'
  >,
): string {
  if (m.effective === m.effective_without_creator) return 'Identique sans vos interactions';
  const people = m.effective_without_creator;
  return `Sans vos interactions : ${H2_READING_LABEL[m.reading_without_creator].toLowerCase()}, ${people} ${people > 1 ? 'utilisateurs' : 'utilisateur'}`;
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
  undecided: 'H1 non tranchée',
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

const H1_REASON_FR: Record<AdminH1Reason, string> = {
  pending: 'Le bilan J28 n’est pas encore clos.',
  stopped_early: 'Arrêt avant J14, sans lien avec la charge de saisie.',
  no_unforeseen: 'Aucun imprévu en 28 jours.',
  favorable: 'Imprévu ajusté, retour positif, saisie légère.',
  load_stop: 'Arrêt lié à la charge de saisie, sans retour positif.',
  unmanaged: 'Imprévu sans ajustement, retour négatif.',
  final_missing: 'Bilan J28 manquant malgré une activité après J14.',
  divergence: 'L’appli a tracé un imprévu, la personne déclare n’en avoir eu aucun.',
  conflicting: 'Retours à la fois positifs et négatifs.',
  partial: 'Aucune règle favorable ou défavorable remplie entièrement.',
};

/** Phrase lisible qui explique pourquoi une personne est classée ainsi. */
export function h1ReasonFr(p: Pick<H1Participant, 'reason' | 'needs_reading' | 'c1'>): string {
  const reason =
    p.reason === 'partial' && (p.c1 ?? 0) > 3
      ? 'Saisie jugée trop lourde (C1 au-dessus de 3), les autres critères ne tranchent pas.'
      : H1_REASON_FR[p.reason];
  return p.needs_reading ? `${reason} Motif d’arrêt commenté, à lire.` : reason;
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
