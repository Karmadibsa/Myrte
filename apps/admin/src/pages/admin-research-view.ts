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
  not_evaluable: 'Non évaluable pour H1',
  pending: 'En cours (J28 pas atteint)',
};

export const H1_VERDICT_LABEL: Record<AdminH1Classification['verdict'], string> = {
  supported: 'H1 soutenue',
  not_supported: 'H1 non soutenue',
  insufficient: 'Données insuffisantes (moins de 5 cas évaluables)',
};

type H1Participant = AdminH1Classification['participants'][number];

/** Phrase lisible qui explique pourquoi une personne est classée ainsi. */
export function h1ReasonFr(p: H1Participant): string {
  const unforeseen = p.unforeseen ? 'imprévu rencontré' : 'aucun imprévu';
  const adjust = p.adjustment_traced ? 'ajustement tracé' : 'aucun ajustement tracé';
  const scores = [
    p.c2a !== null ? `retour C2a ${p.c2a}/5` : null,
    p.c1 !== null ? `charge C1 ${p.c1}/5` : null,
    p.d1 !== null ? `D1 ${p.d1}/10` : null,
  ]
    .filter(Boolean)
    .join(', ');
  switch (p.category) {
    case 'pending':
      return 'Le bilan J28 n’est pas encore dû.';
    case 'not_evaluable':
      return p.unforeseen
        ? 'Arrêt avant le bilan final.'
        : `Aucun imprévu en 28 jours (${unforeseen}).`;
    case 'favorable':
      return `${unforeseen}, ${adjust}, ${scores}.`;
    case 'unfavorable':
      return `${unforeseen}, ${adjust}, ${scores}.`;
    case 'mixed':
      return p.d2 === 'none' && p.adjustment_traced
        ? 'Divergence : l’appli a tracé un ajustement, la personne déclare aucun imprévu.'
        : `Critères partagés ou incomplets : ${unforeseen}, ${adjust}${scores ? `, ${scores}` : ''}.`;
  }
}

/** Part conservée d'une étape à l'autre, en pourcentage entier. */
export function funnelRetention(steps: { count: number }[], index: number): number | null {
  const prev = steps[index - 1];
  const cur = steps[index];
  if (!prev || !cur || prev.count === 0) return null;
  return Math.round((cur.count / prev.count) * 100);
}
