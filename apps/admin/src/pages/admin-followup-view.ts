import type {
  AdminMilestoneState,
  AdminParticipantFollowup,
  AdminStudyFunnel,
} from '@myrte/database';

export type FollowupParticipant = AdminParticipantFollowup['participants'][number];
export type Milestone = FollowupParticipant['milestones'][number];

export function parseFollowup(value: unknown): AdminParticipantFollowup {
  const v = value as AdminParticipantFollowup | null;
  if (
    !v ||
    typeof v !== 'object' ||
    typeof v.as_of !== 'string' ||
    !Array.isArray(v.participants) ||
    !v.participants.every((p) => Array.isArray(p.milestones))
  ) {
    throw new Error('admin_followup_payload_invalid');
  }
  return v;
}

export const MILESTONE_NAME: Record<Milestone['key'], string> = {
  J0: 'Questionnaire J0',
  J14: 'Point J14',
  J28: 'Bilan J28',
  J42: 'Suivi J42',
};

export const MILESTONE_STATE_LABEL: Record<AdminMilestoneState, string> = {
  received: 'Reçu',
  open: 'Ouvert',
  missed: 'Manqué',
  upcoming: 'À venir',
  not_planned: 'Hors collecte',
};

/** « 23 déc. » à partir d'une date sans heure ; lue en UTC pour ne jamais glisser d'un jour. */
export function shortDay(isoDay: string): string {
  return new Date(`${isoDay}T00:00:00Z`).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

export function studyDayLabel(day: number): string {
  return day < 1 ? 'Avant J1' : `Jour ${day}`;
}

export type SituationKind = 'open' | 'missed' | 'waiting' | 'complete';
export type Situation = { kind: SituationKind; label: string; until: string | null };

/**
 * Ce qu'il y a à savoir d'une personne, en une phrase : d'abord ce qui peut encore être rendu,
 * puis ce qui a été manqué, sinon la prochaine étape. J42 n'entre pas dans H1 : le manquer ne
 * place pas la personne parmi celles à suivre.
 */
export function followupSituation(p: FollowupParticipant): Situation {
  const open = p.milestones.find((m) => m.state === 'open');
  if (open) {
    return {
      kind: 'open',
      label: `${MILESTONE_NAME[open.key]} attendu jusqu’au ${shortDay(open.closes_on)}`,
      until: open.closes_on,
    };
  }
  const missed = p.milestones.filter((m) => m.state === 'missed' && m.key !== 'J42');
  if (missed.length > 0) {
    return {
      kind: 'missed',
      label: `${joinFr(missed.map((m) => m.key))} ${missed.length > 1 ? 'manqués' : 'manqué'}`,
      until: null,
    };
  }
  const next = p.milestones.find((m) => m.state === 'upcoming');
  if (next) {
    return {
      kind: 'waiting',
      label: `${MILESTONE_NAME[next.key]} le ${shortDay(next.opens_on)}`,
      until: null,
    };
  }
  return { kind: 'complete', label: 'Rien d’attendu', until: null };
}

export function joinFr(items: readonly string[]): string {
  if (items.length < 2) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} et ${items.at(-1)}`;
}

const KIND_RANK: Record<SituationKind, number> = { open: 0, missed: 1, waiting: 2, complete: 3 };

/** À suivre d'abord : fenêtre qui se ferme le plus tôt, puis questionnaires manqués. */
export function compareSituations(a: Situation, b: Situation): number {
  return KIND_RANK[a.kind] - KIND_RANK[b.kind] || (a.until ?? '').localeCompare(b.until ?? '');
}

export type OpenGroup = {
  key: Milestone['key'];
  codes: string[];
  firstClose: string;
  lastClose: string;
};

/** Questionnaires encore ouverts, regroupés par jalon, le plus pressé en premier. */
export function openMilestones(followup: AdminParticipantFollowup): OpenGroup[] {
  const groups = new Map<Milestone['key'], OpenGroup>();
  for (const p of followup.participants) {
    const m = p.milestones.find((x) => x.state === 'open');
    if (!m) continue;
    const group = groups.get(m.key);
    if (!group) {
      groups.set(m.key, {
        key: m.key,
        codes: [p.participant_code],
        firstClose: m.closes_on,
        lastClose: m.closes_on,
      });
    } else {
      group.codes.push(p.participant_code);
      if (m.closes_on < group.firstClose) group.firstClose = m.closes_on;
      if (m.closes_on > group.lastClose) group.lastClose = m.closes_on;
    }
  }
  return [...groups.values()].sort((a, b) => a.firstClose.localeCompare(b.firstClose));
}

export type FunnelRow = {
  key: string;
  label: string;
  count: number;
  /** Encore possible : questionnaire ouvert. Toujours 0 pour une semaine d'activité. */
  open: number;
  /** Étape atteinte dans le calendrier, mais pas franchie. */
  missing: number;
  /** Pas encore arrivés à cette étape : ce n'est pas une perte. */
  notYet: number;
};

const MILESTONE_OF_STEP: Record<string, Milestone['key']> = {
  j0: 'J0',
  j14: 'J14',
  j28: 'J28',
  j42: 'J42',
};

/**
 * Sépare, pour chaque étape, les personnes perdues de celles qui n'y sont pas encore arrivées.
 * Sans le suivi par participant (`null`), la distinction est inconnue : `null` aussi.
 */
export function funnelRows(
  funnel: Pick<AdminStudyFunnel, 'enrolled' | 'steps'>,
  followup: AdminParticipantFollowup | null,
): FunnelRow[] | null {
  if (!followup) return null;
  return funnel.steps.map((step) => {
    const rest = Math.max(0, funnel.enrolled - step.count);
    const milestone = MILESTONE_OF_STEP[step.key];
    const week = /^s([1-4])$/.exec(step.key)?.[1];
    let open = 0;
    let notYet = 0;
    if (milestone) {
      for (const p of followup.participants) {
        const state = p.milestones.find((m) => m.key === milestone)?.state;
        if (state === 'open') open += 1;
        if (state === 'upcoming' || state === 'not_planned') notYet += 1;
      }
    } else if (week) {
      const firstDay = (Number(week) - 1) * 7 + 1;
      notYet = followup.participants.filter((p) => p.study_day < firstDay).length;
    }
    notYet = Math.min(notYet, rest);
    open = Math.min(open, rest - notYet);
    return {
      key: step.key,
      label: step.label,
      count: step.count,
      open,
      notYet,
      missing: rest - notYet - open,
    };
  });
}

/** L'étape où il manque le plus de monde parmi ceux qui l'ont atteinte (null si personne). */
export function biggestGap(rows: readonly FunnelRow[]): FunnelRow | null {
  return rows.reduce<FunnelRow | null>(
    (best, row) => (row.missing > (best?.missing ?? 0) ? row : best),
    null,
  );
}
