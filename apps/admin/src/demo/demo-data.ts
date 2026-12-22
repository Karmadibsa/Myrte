/**
 * Données fictives de l'admin de démonstration.
 *
 * Générateur à graine : mêmes graine et date de référence, mêmes données. Les personnes sont
 * celles du « Cercle d'Axel » (prénoms seulement), mais l'admin ne montre que des codes
 * pseudonymes (P01…) : aucun prénom, aucune donnée réelle n'est affiché. Les chiffres sont
 * tous fictifs ; `demo-data.test.ts` vérifie les invariants (étapes décroissantes, comptes
 * cohérents, verdict conforme à la règle).
 */
import type {
  AdminCommunityChallenge,
  AdminContractAdherence,
  AdminAdaptationMetrics,
  AdminAnswerEvolution,
  AdminCompanyAdherence,
  AdminCustomLabels,
  AdminGoalTrajectories,
  AdminGroupSankey,
  AdminH1Category,
  AdminH1Classification,
  AdminH1Reason,
  AdminH2Mechanisms,
  AdminH2Reading,
  AdminParticipantFollowup,
  AdminPendingSocial,
  AdminPlatformActivity,
  AdminSocialContent,
  AdminStudyFunnel,
  AdminWaitlistOverview,
  FeedbackReportRow,
} from '@myrte/database';

export const DEMO_SEED = 20261219;
export const DEMO_REFERENCE_DATE = '2026-12-21T09:00:00.000Z';
const DAY = 86_400_000;

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
export function createRng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    chance: (p: number) => next() < p,
    int: (min: number, max: number) => min + Math.floor(next() * (max - min + 1)),
  };
}

/** Le Cercle d'Axel (CDC §15.2) : prénoms seuls, sert à garder un jeu cohérent. */
export const CIRCLE_FIRST_NAMES = [
  'Axel',
  'Prisca',
  'Marie',
  'William',
  'Samuel',
  'Vincent',
  'Gérôme',
  'Matis',
  'Florian',
  'Océane',
  'Mathieu',
  'Maëllia',
  'Stéphane',
  'Thomas',
  'Maxime',
] as const;

export type DemoParticipant = {
  code: string;
  persona: string;
  enrolledAt: string;
  j1: string;
  daysSinceJ1: number;
  withdrawnAt: string | null;
  consentVerifiedAt: string;
  completed: boolean;
  hasJ0: boolean;
  activeWeeks: number;
  hasMid: boolean;
  hasFinal: boolean;
  hasFollowUp: boolean;
  voletE: boolean;
  unforeseen: boolean;
  adjustmentTraced: boolean;
  c1: number | null;
  c2a: number | null;
  d1: number | null;
  d2: 'kept' | 'adjusted' | 'cancelled' | 'none' | null;
  d3: boolean | null;
  reason: AdminH1Reason;
  contract: number;
};

function firstMondayOnOrAfter(date: Date): Date {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const shift = (8 - (d.getUTCDay() || 7)) % 7;
  return new Date(d.getTime() + shift * DAY);
}

/** Mêmes règles, dans le même ordre, que `admin_h1_classification` (migration 0144).
 * La démo n'a ni arrêt lié à la charge en Volet E, ni commentaire à lire. */
function classify(p: Omit<DemoParticipant, 'reason'>): AdminH1Reason {
  const positive = (p.c2a ?? 0) >= 4 || p.d2 === 'adjusted' || p.d3 === true;
  const negative = (p.c2a ?? 6) <= 2 || (p.d1 ?? 11) < 5;
  if (!p.hasFinal && p.daysSinceJ1 <= 31) return 'pending';
  if (!p.hasFinal && !p.hasMid && p.activeWeeks < 3) return 'stopped_early';
  if (!p.unforeseen) return 'no_unforeseen';
  if (!p.hasFinal) return 'final_missing';
  if (p.adjustmentTraced && positive && !negative && p.d2 !== 'none' && (p.c1 ?? 6) <= 3)
    return 'favorable';
  if (!p.adjustmentTraced && p.d2 === 'cancelled' && negative && !positive) return 'unmanaged';
  if (p.d2 === 'none') return 'divergence';
  return positive && negative ? 'conflicting' : 'partial';
}

const CATEGORY_OF: Record<AdminH1Reason, AdminH1Category> = {
  pending: 'pending',
  stopped_early: 'not_evaluable',
  no_unforeseen: 'not_evaluable',
  favorable: 'favorable',
  load_stop: 'unfavorable',
  unmanaged: 'unfavorable',
  final_missing: 'mixed',
  divergence: 'mixed',
  conflicting: 'mixed',
  partial: 'mixed',
};

export function buildDemoParticipants(seed = DEMO_SEED, reference = DEMO_REFERENCE_DATE) {
  const rng = createRng(seed);
  const now = new Date(reference);
  return CIRCLE_FIRST_NAMES.map((persona, index): DemoParticipant => {
    const enrolled = new Date(now.getTime() - (3 + index * 3.6) * DAY);
    const j1 = firstMondayOnOrAfter(enrolled);
    const daysSinceJ1 = Math.floor((now.getTime() - j1.getTime()) / DAY);
    const withdrawn = index === 5 ? new Date(j1.getTime() + 12 * DAY) : null;
    const elapsed = withdrawn ? 12 : daysSinceJ1;
    const hasJ0 = rng.chance(0.93) || index === 0;
    const activeWeeks = Math.max(0, Math.min(4, Math.ceil((elapsed + 1) / 7)));
    const hasMid =
      hasJ0 &&
      elapsed >= 14 &&
      !(withdrawn && elapsed < 14) &&
      rng.chance(elapsed < 18 ? 0.5 : 0.9);
    const hasFinal = !withdrawn && hasJ0 && elapsed >= 28 && rng.chance(elapsed < 32 ? 0.5 : 0.88);
    const unforeseenTrace = rng.chance(0.78);
    const adjustmentTraced = unforeseenTrace && rng.chance(0.72);
    const d2Draw = (['kept', 'adjusted', 'cancelled', 'none'] as const)[rng.int(0, 3)]!;
    const base = {
      code: `P${String(index + 1).padStart(2, '0')}`,
      persona,
      enrolledAt: enrolled.toISOString(),
      j1: j1.toISOString().slice(0, 10),
      daysSinceJ1,
      withdrawnAt: withdrawn ? withdrawn.toISOString() : null,
      consentVerifiedAt: new Date(enrolled.getTime() + 3_600_000).toISOString(),
      completed: hasFinal && elapsed >= 28,
      hasJ0,
      activeWeeks,
      hasMid,
      hasFinal,
      hasFollowUp: hasFinal && elapsed >= 42 && rng.chance(0.7),
      voletE: rng.chance(0.4),
      // Un imprévu déclaré au bilan compte autant qu'un imprévu tracé.
      unforeseen: unforeseenTrace || (hasFinal && d2Draw !== 'none'),
      adjustmentTraced,
      c1: hasFinal ? rng.int(2, 5) : null,
      c2a: hasFinal ? rng.int(2, 5) : null,
      d1: hasFinal ? rng.int(4, 9) : null,
      d2: hasFinal ? d2Draw : null,
      d3: hasFinal ? rng.chance(0.6) : null,
      contract: rng.int(2, 4),
    };
    return { ...base, reason: classify(base) };
  });
}

export function buildFunnel(ps: DemoParticipant[]): AdminStudyFunnel {
  const withdrawn = ps.filter((p) => p.withdrawnAt).length;
  const enrolled = ps.length - withdrawn;
  ps = ps.filter((p) => !p.withdrawnAt);
  // Étapes emboîtées : on ne compte une étape que pour qui a passé la précédente.
  const j0 = ps.filter((p) => p.hasJ0);
  const s = [1, 2, 3, 4].map((w) => ps.filter((p) => p.hasJ0 && p.activeWeeks >= w));
  for (let w = 1; w < 4; w += 1) {
    s[w] = s[w]!.filter((p) => s[w - 1]!.includes(p) && !(p.withdrawnAt && w >= 2));
  }
  const j14 = s[1]!.filter((p) => p.hasMid);
  const j28 = j14.filter((p) => p.hasFinal);
  const j42 = j28.filter((p) => p.hasFollowUp);
  return {
    enrolled,
    withdrawn,
    steps: [
      { key: 'j0', label: 'Questionnaire J0', count: j0.length },
      ...s.map((list, i) => ({
        key: `s${i + 1}`,
        label: `Actifs semaine ${i + 1}`,
        count: list.length,
      })),
      { key: 'j14', label: 'Point J14–J18', count: j14.length },
      { key: 'j28', label: 'Bilan J28–J32', count: j28.length },
      { key: 'j42', label: 'Suivi J42 et au-delà', count: j42.length },
    ],
    volet_e_responses: ps.filter((p) => p.voletE && p.hasJ0).length,
  };
}

export function buildH1(ps: DemoParticipant[]): AdminH1Classification {
  const counts: Record<AdminH1Category, number> = {
    favorable: 0,
    unfavorable: 0,
    mixed: 0,
    not_evaluable: 0,
    pending: 0,
  };
  const withdrawn = ps.filter((p) => p.withdrawnAt).length;
  ps = ps.filter((p) => !p.withdrawnAt);
  for (const p of ps) counts[CATEGORY_OF[p.reason]] += 1;
  const { favorable, unfavorable, mixed } = counts;
  const evaluable = favorable + unfavorable + mixed;
  const verdict: AdminH1Classification['verdict'] =
    evaluable < 5
      ? 'insufficient'
      : favorable * 2 > evaluable
        ? 'supported'
        : unfavorable >= 1 && unfavorable >= favorable
          ? 'not_supported'
          : 'undecided';
  return {
    counts,
    withdrawn,
    evaluable,
    verdict,
    participants: ps.map((p) => ({
      participant_code: p.code,
      category: CATEGORY_OF[p.reason],
      reason: p.reason,
      needs_reading: false,
      unforeseen: p.unforeseen,
      adjustment_traced: p.adjustmentTraced,
      c1: p.c1,
      c2a: p.c2a,
      d1: p.d1,
      d2: p.d2,
      d3: p.d3,
    })),
  };
}

export function buildH2(ps: DemoParticipant[], seed = DEMO_SEED): AdminH2Mechanisms {
  const rng = createRng(seed + 2);
  const cohort = ps.filter((p) => p.hasJ0 && !p.withdrawnAt).length;
  const finals = ps.filter((p) => p.hasFinal).length;
  // Chaque bilan final donne une réponse et une seule par mécanisme (D4a, puis D4b).
  // Au plus une réponse d'effet par utilisateur réel, le reste répond « Non utilisé ».
  const answers = (users: number) => {
    const n = { favorable: 0, neutral: 0, unfavorable: 0, unused: 0 };
    for (let i = 0; i < finals; i += 1) {
      if (i >= users || rng.chance(0.2)) n.unused += 1;
      else n[(['favorable', 'favorable', 'neutral', 'unfavorable'] as const)[rng.int(0, 3)]!] += 1;
    }
    return n;
  };
  const mech = (
    key: AdminH2Mechanisms['mechanisms'][number]['key'],
    label: string,
    reachable: number,
    exposureKnown = true,
  ) => {
    const effective = rng.int(Math.ceil(reachable / 3), reachable);
    const motivation = answers(effective);
    const maintenance = answers(effective);
    const pressure = rng.int(0, 1);
    // Le concepteur est l'ami de quelques personnes ; le défi coopératif n'est jamais retiré.
    const gone = key === 'community' ? 0 : Math.min(2, effective);
    const read = (users: number): AdminH2Reading =>
      users < 3
        ? 'too_few'
        : motivation.favorable * 2 > users && pressure === 0
          ? 'encouraging'
          : 'not_encouraging';
    const opinions = finals - motivation.unused;
    return {
      key,
      label,
      trace_available: true,
      exposed: exposureKnown ? reachable : null,
      effective,
      motivation,
      maintenance,
      pressure_reported: pressure,
      exposed_without_creator: exposureKnown ? Math.max(0, reachable - gone) : null,
      effective_without_creator: effective - gone,
      reading: read(opinions),
      reading_without_creator: read(Math.max(0, opinions - gone)),
    };
  };
  const sent = rng.int(3, 7);
  return {
    cohort_size: cohort,
    final_questionnaires: finals,
    mechanisms: [
      mech('circle', 'Cercle d’amis', Math.max(1, cohort - 2)),
      mech('support', 'Coup de mou', Math.max(1, cohort - 4)),
      mech('outings', 'Sorties locales', Math.max(1, Math.floor(cohort / 2)), false),
      mech('challenges', 'Défis', Math.max(1, cohort - 2)),
      mech('community', 'Défi coopératif global', Math.max(1, cohort - 5), false),
    ],
    support_24h_link: {
      requests: sent,
      no_session_in_window: Math.floor(sent / 3),
      by_final_state: {
        completed_as_planned: sent - Math.floor(sent / 3) - 2,
        completed_adapted: 1,
        cancelled: 1,
      },
    },
  };
}

export function buildSankey(ps: DemoParticipant[], seed = DEMO_SEED): AdminGroupSankey {
  const rng = createRng(seed + 3);
  const sources = ['planned', 'spontaneous'] as const;
  const contexts = ['normal', 'weather', 'late_work', 'fatigue', 'other'] as const;
  const outcomes = ['maintained', 'saved', 'adapted', 'rest', 'cancelled'] as const;
  const planned = ps.reduce((n, p) => n + p.contract * Math.min(4, p.activeWeeks), 0);
  const flowsContext = new Map<string, number>();
  const flowsOutcome = new Map<string, number>();
  let sessions = 0;
  for (let i = 0; i < planned; i += 1) {
    const source = rng.chance(0.12) ? sources[1] : sources[0];
    const context =
      source === 'spontaneous' ? 'normal' : contexts[rng.chance(0.62) ? 0 : rng.int(1, 4)]!;
    const outcome =
      context === 'normal' ? outcomes[rng.chance(0.9) ? 0 : 4]! : outcomes[rng.int(0, 4)]!;
    flowsContext.set(`${source}|${context}`, (flowsContext.get(`${source}|${context}`) ?? 0) + 1);
    flowsOutcome.set(`${context}|${outcome}`, (flowsOutcome.get(`${context}|${outcome}`) ?? 0) + 1);
    sessions += 1;
  }
  const rows = <T>(map: Map<string, number>, make: (a: string, b: string, n: number) => T) =>
    [...map.entries()].sort().map(([k, n]) => make(...(k.split('|') as [string, string]), n));
  return {
    sessions,
    rest_available: true,
    source_to_context: rows(flowsContext, (source, context, count) => ({ source, context, count })),
    context_to_outcome: rows(flowsOutcome, (context, outcome, count) => ({
      context,
      outcome,
      count,
    })),
  };
}

export function buildGoalTrajectories(
  ps: DemoParticipant[],
  seed = DEMO_SEED,
): AdminGoalTrajectories {
  const rng = createRng(seed + 4);
  const series: AdminGoalTrajectories['series'] = [];
  for (const p of ps.filter((x) => x.hasJ0)) {
    const start = rng.int(3, 6);
    const points = [{ day: 0, value: start }];
    if (p.hasMid) points.push({ day: 14, value: Math.min(10, start + rng.int(0, 2)) });
    if (p.hasFinal) points.push({ day: 28, value: Math.min(10, start + rng.int(0, 3)) });
    series.push({
      participant_code: p.code,
      category: 'wellbeing',
      unit: 'sur 10',
      start_value: start,
      points,
    });
  }
  return { goals: series.length, series };
}

export function buildAdherence(ps: DemoParticipant[], seed = DEMO_SEED): AdminContractAdherence {
  const rng = createRng(seed + 5);
  const rows: AdminContractAdherence['participants'] = [];
  const weeks: AdminContractAdherence['weeks'] = [];
  for (let w = 1; w <= 4; w += 1) {
    let done = 0,
      doneInitial = 0,
      doneActive = 0,
      initial = 0,
      active = 0,
      n = 0;
    for (const p of ps) {
      if (!p.hasJ0 || p.daysSinceJ1 < w * 7) continue;
      const paused = rng.chance(0.06);
      const target = p.contract;
      const activeTarget = paused ? 0 : Math.max(1, target - (rng.chance(0.25) ? 1 : 0));
      const made = Math.min(
        target + 1,
        Math.max(0, activeTarget - (rng.chance(0.3) ? 1 : 0) + (rng.chance(0.1) ? 1 : 0)),
      );
      n += 1;
      done += made;
      // Plafond par personne, comme dans la migration 0144.
      doneInitial += Math.min(made, target);
      doneActive += Math.min(made, activeTarget);
      initial += target;
      active += activeTarget;
      rows.push({
        participant_code: p.code,
        week_index: w,
        paused,
        a_initial: Math.round(Math.min(1, made / target) * 100) / 100,
        a_actif:
          activeTarget === 0 ? null : Math.round(Math.min(1, made / activeTarget) * 100) / 100,
      });
    }
    if (n > 0) {
      weeks.push({
        week_index: w,
        participants: n,
        done,
        initial_contract: initial,
        active_contract: active,
        a_initial: Math.round((doneInitial / initial) * 100) / 100,
        a_actif: active === 0 ? null : Math.round((doneActive / active) * 100) / 100,
      });
    }
  }
  return { context_breakdown_available: false, weeks, participants: rows };
}

export function buildPlatform(ps: DemoParticipant[]): AdminPlatformActivity {
  return {
    enrollment_open: true,
    max_participants: 30,
    participants: ps.length,
    friend_requests_pending: 2,
    friend_requests_24h: 5,
    invites_active: 3,
    encouragements_24h: 11,
    thresholds: { requests_24h: 20, encouragements_24h: 30, invites_24h: 10 },
    to_review: [],
  };
}

export function buildPending(): AdminPendingSocial {
  return {
    friend_requests: [
      { id: 'demo-fr-1', created_at: '2026-12-19T07:40:00.000Z', from: 'P03', to: 'U-4f1c2a' },
      { id: 'demo-fr-2', created_at: '2026-12-18T21:05:00.000Z', from: 'U-9ab310', to: 'P07' },
    ],
    invitations: [
      {
        id: 'demo-inv-1',
        created_at: '2026-12-17T10:00:00.000Z',
        expires_at: '2026-12-24T10:00:00.000Z',
        used_count: 1,
        max_uses: 3,
        creator: 'P01',
      },
    ],
  };
}

export function buildWaitlist(): AdminWaitlistOverview {
  const entries = [
    ['d1', 'a***@example.org', 'landing', '2026-12-16T18:02:00.000Z', false],
    ['d2', 'm***@example.org', 'signup_closed', '2026-12-17T08:41:00.000Z', false],
    ['d3', 'l***@example.org', 'landing', '2026-12-18T12:15:00.000Z', false],
    ['d4', 'p***@example.org', 'signup_closed', '2026-12-18T19:30:00.000Z', false],
    ['d5', 's***@example.org', 'landing', '2026-12-19T06:50:00.000Z', false],
  ] as const;
  return {
    total: entries.length,
    study_interested: 3,
    not_notified: entries.length,
    by_source: { landing: 3, signup_closed: 2 },
    entries: entries.map(([id, email, source, created_at, notified]) => ({
      id,
      email,
      source,
      created_at,
      notified,
    })),
  };
}

export function buildChallenges(): AdminCommunityChallenge[] {
  return [
    {
      id: 'demo-ch-1',
      title: 'Pierre à l’édifice de janvier',
      starts_on: '2027-01-04',
      ends_on: '2027-01-31',
      target_sessions: 120,
      created_at: '2026-12-18T09:00:00.000Z',
      cancelled: false,
      status: 'upcoming',
      participants_count: 4,
      total_sessions: 0,
      collective_pct: 0,
    },
  ];
}

export function buildSocialContent(): AdminSocialContent {
  return {
    posts: [
      {
        id: 'demo-p1',
        author: 'P01',
        body: 'Sortie tranquille ce matin, 8 km à mon rythme.',
        has_photo: false,
        visibility: 'friends',
        created_at: '2026-12-19T07:10:00.000Z',
        hidden: false,
      },
      {
        id: 'demo-p2',
        author: 'U-4f1c2a',
        body: 'Plan B activé sous la pluie : renfo à la maison.',
        has_photo: true,
        visibility: 'close_friends',
        created_at: '2026-12-18T17:45:00.000Z',
        hidden: false,
      },
    ],
    comments: [
      {
        id: 'demo-c1',
        post_id: 'demo-p1',
        author: 'P03',
        body: 'Bravo, on s’y met aussi !',
        created_at: '2026-12-19T07:30:00.000Z',
        hidden: false,
      },
    ],
    posts_more: false,
    comments_more: false,
  };
}

export function buildParticipantList(ps: DemoParticipant[]) {
  return ps.map((p) => ({
    participant_code: p.code,
    study_version: 'demo',
    enrolled_at: p.enrolledAt,
    consent_verified_at: p.consentVerifiedAt,
    withdrawn_at: p.withdrawnAt,
    study_completed_at: p.completed ? new Date(Date.parse(p.j1) + 28 * DAY).toISOString() : null,
    research_data_allowed: true,
  }));
}

export function buildCohortOverview(ps: DemoParticipant[]) {
  return [
    {
      participants_count: ps.length,
      onboarding_completed_count: ps.filter((p) => p.hasJ0).length,
      active_last_7_days_count: ps.filter((p) => !p.withdrawnAt && p.daysSinceJ1 >= 0).length,
      weekly_reviews_last_7_days_count:
        ps.filter((p) => p.activeWeeks >= 1 && !p.withdrawnAt).length - 2,
      sessions_last_7_days_count: ps.reduce((n, p) => n + (p.withdrawnAt ? 0 : p.contract), 0),
      trends_last_42_days_count: 38,
      encouragements_last_42_days_count: 64,
      support_requests_last_42_days_count: 9,
    },
  ];
}

export function buildH1WeeklyMetrics(ps: DemoParticipant[], seed = DEMO_SEED) {
  const rng = createRng(seed + 6);
  return ps
    .filter((p) => p.hasJ0 && !p.withdrawnAt && p.daysSinceJ1 >= 0)
    .map((p) => {
      const planned = p.contract;
      const adapted = rng.int(0, 1);
      const cancelled = rng.chance(0.25) ? 1 : 0;
      const rest = !cancelled && rng.chance(0.2) ? 1 : 0;
      const more = planned > adapted + cancelled + rest && rng.chance(0.2) ? 1 : 0;
      return {
        participant_code: p.code,
        planned_count: planned,
        completed_as_planned_count: Math.max(0, planned - adapted - cancelled - rest - more),
        completed_plus_count: more,
        completed_adapted_count: adapted,
        rest_decision_count: rest,
        cancelled_count: cancelled,
        spontaneous_count: rng.chance(0.2) ? 1 : 0,
        rescheduled_events_count: rng.int(0, 2),
        weekly_review_completed: rng.chance(0.8),
      };
    });
}

export function buildH2Metrics(ps: DemoParticipant[], seed = DEMO_SEED) {
  const rng = createRng(seed + 7);
  return ps
    .filter((p) => p.hasJ0 && !p.withdrawnAt)
    .map((p) => {
      const friends = rng.int(1, 6);
      const received = rng.int(0, 2);
      return {
        participant_code: p.code,
        accepted_friendships_count: friends,
        // Un proche est un ami, et on ne répond qu'à un coup de mou reçu.
        close_friend_flags_count: rng.int(0, Math.min(2, friends)),
        encouragements_sent_count: rng.int(0, 12),
        encouragements_received_count: rng.int(0, 12),
        support_requests_sent_count: rng.int(0, 2),
        support_requests_received_count: received,
        support_requests_responded_count: rng.int(0, received),
      };
    });
}

/** Entretiens planifiés à la main : mêmes types et statuts que `private.study_actions`. */
export function buildStudyStatus(ps: DemoParticipant[]) {
  const reference = Date.parse(DEMO_REFERENCE_DATE);
  const rows: Array<{
    participant_code: string;
    action_type: 'interview_initial' | 'interview_mid' | 'interview_final';
    due_at: string;
    status: 'upcoming' | 'available' | 'completed' | 'skipped';
    completed_at: string | null;
  }> = [];
  for (const p of ps.filter((_, index) => index % 4 === 1)) {
    for (const [action_type, offset] of [
      ['interview_initial', 0],
      ['interview_mid', 14],
      ['interview_final', 28],
    ] as const) {
      const due = Date.parse(p.j1) + offset * DAY + 17 * 3_600_000;
      const past = due < reference;
      const skipped = p.withdrawnAt !== null && due > Date.parse(p.withdrawnAt);
      const late = past && reference - due < 3 * DAY;
      rows.push({
        participant_code: p.code,
        action_type,
        due_at: new Date(due).toISOString(),
        status: skipped ? 'skipped' : late ? 'available' : past ? 'completed' : 'upcoming',
        completed_at: past && !skipped && !late ? new Date(due + 2_700_000).toISOString() : null,
      });
    }
  }
  return rows;
}

/** Même découpage en fenêtres que `admin_participant_followup` (migration 0136). */
export function buildFollowup(ps: DemoParticipant[]): AdminParticipantFollowup {
  const today = DEMO_REFERENCE_DATE.slice(0, 10);
  const plus = (day: string, n: number) =>
    new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10);
  return {
    as_of: today,
    participants: ps
      .filter((p) => !p.withdrawnAt)
      .map((p) => ({
        participant_code: p.code,
        j1: p.j1,
        study_day: p.daysSinceJ1 + 1,
        milestones: (
          [
            ['J0', 0, p.hasJ0],
            ['J14', 14, p.hasMid],
            ['J28', 28, p.hasFinal],
            ['J42', 42, p.hasFollowUp],
          ] as const
        ).map(([key, slot, received]) => {
          const opens_on = slot === 0 ? p.enrolledAt.slice(0, 10) : plus(p.j1, slot - 1);
          const closes_on = plus(p.j1, slot === 0 ? 12 : slot + 3);
          const state = received
            ? 'received'
            : today < opens_on
              ? 'upcoming'
              : today <= closes_on
                ? 'open'
                : 'missed';
          return { key, state, opens_on, closes_on };
        }),
      })),
  };
}

export function buildParticipantSummary(ps: DemoParticipant[], code: string) {
  const p = ps.find((x) => x.code === code);
  if (!p) return [];
  const visible = !p.withdrawnAt;
  return [
    {
      participant_code: p.code,
      study_version: 'demo',
      enrolled_at: p.enrolledAt,
      consent_verified_at: p.consentVerifiedAt,
      withdrawn_at: p.withdrawnAt,
      study_completed_at: p.completed ? new Date(Date.parse(p.j1) + 28 * DAY).toISOString() : null,
      onboarding_completed_at: visible && p.hasJ0 ? p.enrolledAt : null,
      weeks_since_enrollment: Math.floor(
        (Date.parse(DEMO_REFERENCE_DATE) - Date.parse(p.enrolledAt)) / (7 * DAY),
      ),
      current_week_review_completed: visible ? false : null,
      app_version_at_entry: 'demo',
      behavioral_data_visible: visible,
    },
  ];
}

export function buildFeedback(): FeedbackReportRow[] {
  return [
    {
      id: 'demo-fb-1',
      kind: 'bug',
      route_path: '/semaine',
      category: 'Affichage',
      severity: 'annoying',
      summary: 'Le bouton Décaler passe sous le menu en bas de l’écran.',
      status: 'new',
      created_at: '2026-12-20T18:12:00.000Z',
    },
    {
      id: 'demo-fb-2',
      kind: 'idea',
      route_path: '/bilan',
      category: 'Graphique',
      severity: 'suggestion',
      summary: 'Voir le total de la semaine à côté des barres.',
      status: 'triaged',
      created_at: '2026-12-19T12:40:00.000Z',
    },
  ];
}

/** Noms fictifs, avec le même seuil de 3 personnes que la migration 0145. */
export function buildCustomLabels(ps: DemoParticipant[]): AdminCustomLabels {
  return {
    min_people: 3,
    cohort_size: ps.filter((p) => !p.withdrawnAt).length,
    groups: [
      {
        kind: 'tags',
        creators: 9,
        distinct_labels: 11,
        hidden_labels: 8,
        labels: [
          { label: 'côtes', people: 6 },
          { label: 'pause midi', people: 4 },
          { label: 'récupération', people: 3 },
        ],
      },
      {
        kind: 'sports',
        creators: 5,
        distinct_labels: 4,
        hidden_labels: 3,
        labels: [{ label: 'yoga', people: 3 }],
      },
    ],
  };
}

/** Mêmes contrats actifs que `buildAdherence`, avec des adaptations fictives. */
export function buildAdaptation(ps: DemoParticipant[], seed = DEMO_SEED): AdminAdaptationMetrics {
  const rng = createRng(seed + 9);
  const shape = (c: Omit<AdminAdaptationMetrics['total'], 'd_adapt' | 'r_replan'>) => ({
    ...c,
    d_adapt: c.active_contract > 0 ? c.adapted / c.active_contract : null,
    r_replan: c.moved > 0 ? c.moved_done / c.moved : null,
  });
  const total = {
    weeks: 0,
    active_contract: 0,
    adapted: 0,
    adapted_minutes: 0,
    adapted_meters: 0,
    adapted_gain_meters: 0,
    moved: 0,
    moved_done: 0,
    plan_b: 0,
    plan_b_done: 0,
  };
  const participants = ps
    .filter((p) => p.hasJ0 && !p.withdrawnAt && p.daysSinceJ1 >= 7)
    .map((p) => {
      const weeks = Math.min(4, Math.floor(p.daysSinceJ1 / 7));
      const adapted = rng.chance(0.75) ? 1 : 0;
      const moved = rng.int(0, weeks);
      const planB = rng.int(0, 2);
      const row = {
        weeks,
        active_contract: p.contract * weeks,
        adapted,
        adapted_minutes: adapted * 30,
        adapted_meters: adapted * 3500,
        adapted_gain_meters: adapted * 120,
        moved,
        moved_done: rng.int(Math.floor(moved / 2), moved),
        plan_b: planB,
        plan_b_done: rng.int(0, planB),
      };
      for (const key of Object.keys(total) as Array<keyof typeof total>) total[key] += row[key];
      return { participant_code: p.code, ...shape(row) };
    });
  return { total: shape(total), participants };
}

/** Notes fictives : J0 pour les volets A et B, à partir de J14 pour l'application. */
export function buildEvolution(ps: DemoParticipant[], seed = DEMO_SEED): AdminAnswerEvolution {
  const rng = createRng(seed + 10);
  const habits = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'b1', 'b_goals'];
  const app = ['c1', 'c2a', 'c2b', 'c3', 'c4'];
  const answers: AdminAnswerEvolution['answers'] = [];
  for (const p of ps.filter((x) => !x.withdrawnAt)) {
    for (const item of [...habits, ...app, 'd1']) {
      const max = item.startsWith('b') || item === 'd1' ? 10 : 5;
      const falls = ['a4', 'c1', 'c4'].includes(item);
      let value = falls ? rng.int(2, 4) : rng.int(2, max - 1);
      for (const [milestone, reached] of [
        ['J0', p.hasJ0 && habits.includes(item)],
        ['J14', p.hasMid && item !== 'd1'],
        ['J28', p.hasFinal],
        ['J42', p.hasFollowUp && item !== 'd1'],
      ] as const) {
        if (!reached) continue;
        answers.push({ participant_code: p.code, milestone, item, value });
        const step = rng.chance(0.45) ? 1 : rng.chance(0.2) ? -1 : 0;
        value = Math.min(max, Math.max(1, value + (falls ? -step : step)));
      }
    }
  }
  return { answers };
}

/** Total proche de `buildAdherence`, réparti entre les contextes. */
export function buildCompany(ps: DemoParticipant[]): AdminCompanyAdherence {
  const weeks = buildAdherence(ps).weeks;
  const total = weeks.reduce((n, w) => n + w.active_contract, 0);
  const people = ps.filter((p) => p.hasJ0 && !p.withdrawnAt && p.daysSinceJ1 >= 7).length;
  return {
    contexts: (
      [
        ['solo', 0.45, 0.82, 1],
        ['duo', 0.2, 0.9, 0.6],
        ['group', 0.12, 0.88, 0.4],
        ['unknown', 0.23, 0.7, 0.7],
      ] as const
    ).map(([key, share, rate, reach]) => {
      const planned = Math.round(total * share);
      const done = Math.round(planned * rate);
      return {
        key,
        people: Math.round(people * reach),
        planned,
        done,
        rate: planned > 0 ? done / planned : null,
      };
    }),
  };
}
