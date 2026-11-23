import type { ObstacleKind, SessionRecord, SocialContextMode } from '../data/cercle-axel-seed';

export type SankeyOutcomeId =
  'maintained' | 'plan_b_rescheduled' | 'adapted' | 'rest' | 'cancelled';

export interface SankeyOutcomeBucket {
  id: SankeyOutcomeId;
  label: string;
  count: number;
  sessions: SessionRecord[];
}

export interface SankeyFlowSummary {
  initialPlannedCount: number;
  bonusCount: number;
  normalSlotCount: number;
  obstacleSlotCount: number;
  obstacleBreakdown: Record<Exclude<ObstacleKind, 'none'>, number>;
  outcomes: Record<SankeyOutcomeId, SankeyOutcomeBucket>;
  savedFromObstacleCount: number;
  savedFromObstaclePct: number;
  adaptedTotalMinutes: number;
  adaptedTotalKm: number;
  counterfactualCount: number;
  counterfactualMinutes: number;
  counterfactualKm: number;
  summarySentence: string;
}

export interface WeeklyBarPoint {
  weekLabel: string;
  done: number;
  planB: number;
  adapted: number;
  bonus: number;
  rest: number;
  cancelled: number;
  target: number;
}

export interface SocialContextRetentionPoint {
  context: SocialContextMode;
  label: string;
  total: number;
  completed: number;
  retentionPct: number;
}

export type H1Classification = 'favorable' | 'defavorable' | 'mixte' | 'non_evaluable';

export interface AdminParticipantRow {
  studyId: string;
  stageReached: 'J0' | 'J14' | 'J28' | 'J42+';
  aInitialPct: number;
  aActifPct: number;
  dAdaptPct: number;
  mAdaptMinutes: number;
  obstaclesCount: number;
  adjustmentsTracedCount: number;
  c1Score: number;
  c2aScore: number;
  d1Score: number | null;
  d2Positive: boolean;
  d3Adjusted: boolean;
  hasJ14: boolean;
  hasJ28: boolean;
  voletETriggered: boolean;
  customTags: readonly string[];
}

export interface H2MechanismRow {
  id: string;
  label: string;
  exposedCount: number;
  activeUsersCount: number;
  d4aFavorable: number;
  d4bFavorable: number;
  pressureCount: number;
  linkageNote: string;
}

export interface H1CohortVerdict {
  counts: Record<H1Classification, number>;
  evaluableCount: number;
  meetsPilotThreshold: boolean;
  majorityFavorable: boolean;
}

function formatHoursMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h <= 0) return `${m} min`;
  return `${h}h${m.toString().padStart(2, '0')}`;
}

export function classifySessionOutcome(session: SessionRecord): SankeyOutcomeId | null {
  if (session.status === 'planned') return null;
  if (session.status === 'completed_as_planned' || session.status === 'completed_plus') {
    return 'maintained';
  }
  if (session.status === 'completed_adapted') {
    if (session.usedPlanB || Boolean(session.rescheduledAt)) {
      return 'plan_b_rescheduled';
    }
    return 'adapted';
  }
  if (session.status === 'rest_decision') return 'rest';
  return 'cancelled';
}

export function computeSankeyFlows(sessions: readonly SessionRecord[]): SankeyFlowSummary {
  const resolved = sessions.filter((s) => s.status !== 'planned');
  const initialPlannedCount = resolved.filter((s) => s.inInitialContract).length;
  const bonusCount = resolved.filter((s) => !s.inInitialContract || s.isSpontaneousBonus).length;

  const obstacleBreakdown: Record<Exclude<ObstacleKind, 'none'>, number> = {
    work_time: 0,
    fatigue: 0,
    weather: 0,
    mild_discomfort: 0,
    unexpected: 0,
  };

  let normalSlotCount = 0;
  let obstacleSlotCount = 0;

  const outcomes: Record<SankeyOutcomeId, SankeyOutcomeBucket> = {
    maintained: { id: 'maintained', label: 'Maintenues (Fait / Fait+)', count: 0, sessions: [] },
    plan_b_rescheduled: {
      id: 'plan_b_rescheduled',
      label: 'Sauvées (Plan B / Décalées)',
      count: 0,
      sessions: [],
    },
    adapted: { id: 'adapted', label: 'Adaptées', count: 0, sessions: [] },
    rest: { id: 'rest', label: 'Repos choisi', count: 0, sessions: [] },
    cancelled: { id: 'cancelled', label: 'Annulées', count: 0, sessions: [] },
  };

  let savedFromObstacleCount = 0;
  let adaptedTotalMinutes = 0;
  let adaptedTotalKm = 0;
  let counterfactualCount = 0;
  let counterfactualMinutes = 0;
  let counterfactualKm = 0;

  for (const s of resolved) {
    if (s.obstacle === 'none') {
      normalSlotCount += 1;
    } else {
      obstacleSlotCount += 1;
      obstacleBreakdown[s.obstacle] += 1;
    }

    const bucketId = classifySessionOutcome(s);
    if (!bucketId) continue;
    outcomes[bucketId].count += 1;
    outcomes[bucketId].sessions.push(s);

    if (
      s.obstacle !== 'none' &&
      (bucketId === 'maintained' || bucketId === 'plan_b_rescheduled' || bucketId === 'adapted')
    ) {
      savedFromObstacleCount += 1;
    }

    if (s.status === 'completed_adapted') {
      adaptedTotalMinutes += s.actualMinutes;
      adaptedTotalKm += s.actualKm;
      if (s.counterfactualChecked) {
        counterfactualCount += 1;
        counterfactualMinutes += s.actualMinutes;
        counterfactualKm += s.actualKm;
      }
    }
  }

  adaptedTotalKm = Math.round(adaptedTotalKm * 10) / 10;
  counterfactualKm = Math.round(counterfactualKm * 10) / 10;

  const savedFromObstaclePct =
    obstacleSlotCount > 0 ? Math.round((savedFromObstacleCount / obstacleSlotCount) * 100) : 100;

  const volumePhrase =
    counterfactualCount > 0
      ? `représentant ${formatHoursMinutes(counterfactualMinutes)} et ${counterfactualKm} km maintenus grâce à l’adaptation (${counterfactualCount} avec contrefactuel confirmé)`
      : `représentant ${formatHoursMinutes(adaptedTotalMinutes)} et ${adaptedTotalKm} km réalisés lors de séances adaptées`;

  const obstacleWord = obstacleSlotCount <= 1 ? 'séance perturbée' : 'séances perturbées';
  const savedVerb = savedFromObstacleCount <= 1 ? 'a été préservée' : 'ont été préservées';
  const maintainedWord = outcomes.maintained.count <= 1 ? 'séance maintenue' : 'séances maintenues';

  const summarySentence =
    obstacleSlotCount > 0
      ? `Sur ${obstacleSlotCount} ${obstacleWord} par un imprévu sur S1–S4, ${savedFromObstacleCount} ${savedVerb} (${savedFromObstaclePct} %) via votre Plan de secours ou une adaptation, ${volumePhrase}.`
      : `Aucune séance perturbée sur la période analysée : ${outcomes.maintained.count} ${maintainedWord} telles que prévues.`;

  return {
    initialPlannedCount,
    bonusCount,
    normalSlotCount,
    obstacleSlotCount,
    obstacleBreakdown,
    outcomes,
    savedFromObstacleCount,
    savedFromObstaclePct,
    adaptedTotalMinutes,
    adaptedTotalKm,
    counterfactualCount,
    counterfactualMinutes,
    counterfactualKm,
    summarySentence,
  };
}

export function computeWeeklySeries(
  sessions: readonly SessionRecord[],
  weeklyTarget: number,
): WeeklyBarPoint[] {
  const weeks: (1 | 2 | 3 | 4)[] = [1, 2, 3, 4];
  return weeks.map((w) => {
    const inWeek = sessions.filter((s) => s.weekIndex === w);
    let done = 0;
    let planB = 0;
    let adapted = 0;
    let bonus = 0;
    let rest = 0;
    let cancelled = 0;

    for (const s of inWeek) {
      if (s.isSpontaneousBonus) {
        bonus += 1;
        continue;
      }
      const outcome = classifySessionOutcome(s);
      if (outcome === 'maintained') done += 1;
      else if (outcome === 'plan_b_rescheduled') planB += 1;
      else if (outcome === 'adapted') adapted += 1;
      else if (outcome === 'rest') rest += 1;
      else if (outcome === 'cancelled') cancelled += 1;
    }

    return {
      weekLabel: `S${w}`,
      done,
      planB,
      adapted,
      bonus,
      rest,
      cancelled,
      target: weeklyTarget,
    };
  });
}

export function computeSocialContextRetention(
  sessions: readonly SessionRecord[],
): SocialContextRetentionPoint[] {
  const specs: { context: SocialContextMode; label: string }[] = [
    { context: 'group', label: 'En groupe (Blablarun / Club)' },
    { context: 'duo', label: 'À deux (Binôme / Proche)' },
    { context: 'solo', label: 'En solo' },
  ];

  const resolved = sessions.filter(
    (s) => s.inInitialContract && s.status !== 'planned' && s.status !== 'rest_decision',
  );

  return specs.map(({ context, label }) => {
    const subset = resolved.filter((s) => s.socialContext === context);
    const completed = subset.filter(
      (s) =>
        s.status === 'completed_as_planned' ||
        s.status === 'completed_plus' ||
        s.status === 'completed_adapted',
    ).length;
    const total = subset.length;
    return {
      context,
      label,
      total,
      completed,
      retentionPct: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  });
}

/**
 * Classement mutuellement exclusif H1 (CDC §7.2 / Annexe E.2)
 */
export function classifyH1Participant(p: AdminParticipantRow): H1Classification {
  if (!p.hasJ14) {
    return 'non_evaluable';
  }
  if (p.hasJ28 && p.obstaclesCount === 0 && !p.d2Positive) {
    return 'non_evaluable';
  }
  if (
    p.hasJ28 &&
    p.obstaclesCount > 0 &&
    p.adjustmentsTracedCount > 0 &&
    (p.c2aScore >= 4 || p.d2Positive || p.d3Adjusted) &&
    p.c1Score <= 3
  ) {
    return 'favorable';
  }
  if (
    (p.obstaclesCount > 0 &&
      p.adjustmentsTracedCount === 0 &&
      (p.c2aScore <= 2 || (p.d1Score !== null && p.d1Score < 5))) ||
    (!p.hasJ28 && p.c1Score >= 4)
  ) {
    return 'defavorable';
  }
  return 'mixte';
}

export function evaluateH1CohortVerdict(rows: readonly AdminParticipantRow[]): H1CohortVerdict {
  const counts: Record<H1Classification, number> = {
    favorable: 0,
    defavorable: 0,
    mixte: 0,
    non_evaluable: 0,
  };

  for (const row of rows) {
    counts[classifyH1Participant(row)] += 1;
  }

  const evaluableCount = counts.favorable + counts.defavorable + counts.mixte;
  return {
    counts,
    evaluableCount,
    meetsPilotThreshold: evaluableCount >= 5,
    majorityFavorable: evaluableCount > 0 && counts.favorable > evaluableCount / 2,
  };
}

export function buildAnonymizedResearchExport(
  participants: readonly AdminParticipantRow[],
  h2Rows: readonly H2MechanismRow[],
  customTags: readonly string[],
): string {
  const verdict = evaluateH1CohortVerdict(participants);
  return JSON.stringify(
    {
      schemaVersion: 'myrte-research-export-v2',
      exportedAt: new Date().toISOString(),
      creatorAccountExcluded: true,
      pseudonymizedParticipants: participants.map((p) => ({
        studyId: p.studyId,
        stageReached: p.stageReached,
        aInitialPct: p.aInitialPct,
        aActifPct: p.aActifPct,
        dAdaptPct: p.dAdaptPct,
        mAdaptMinutes: p.mAdaptMinutes,
        h1Category: classifyH1Participant(p),
        c1Load: p.c1Score,
        c2aAdaptationUsefulness: p.c2aScore,
        d1GlobalScore: p.d1Score,
        voletETriggered: p.voletETriggered,
      })),
      h1Summary: verdict,
      h2Mechanisms: h2Rows,
      observedCustomTags: Array.from(new Set(customTags)),
    },
    null,
    2,
  );
}
