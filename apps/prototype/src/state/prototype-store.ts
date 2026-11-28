import {
  CIRCLE_MEMBERS,
  SPORTS_CATALOG,
  createInitialBodyMetrics,
  createInitialGoals,
  createInitialRoutineSlots,
  createInitialSessions,
  createInitialSosAlerts,
  type ActivePersonaId,
  type AdaptationType,
  type BodyMetricsTrack,
  type GoalRecord,
  type ObstacleKind,
  type RoutineSlot,
  type SessionRecord,
  type SessionStatus,
  type SocialContextMode,
  type SosAlertItem,
  type SportId,
} from '../data/cercle-axel-seed';
import {
  INITIAL_BINGO_CELLS,
  INITIAL_FEED_POSTS,
  type FeedPost,
  type ReactionKind,
} from '../data/social-seed';
import type { BingoCell } from '../social/challenge-scoring';
import type { StorageLike } from './prototype-state';

export type WeekMode = 'normal' | 'light' | 'pause';
export type CommentPrivacyMode = 'salon_convivial' | 'cloisonne';

export interface WeeklyKpiSummary {
  initialContractCount: number;
  activeDenominator: number;
  completedCount: number;
  adaptedCount: number;
  planBCount: number;
  rescheduledCount: number;
  restCount: number;
  cancelledCount: number;
  plannedRemainingCount: number;
  bonusCount: number;
  regularityActivePct: number | null;
  regularityInitialPct: number | null;
  adaptRatePct: number;
  adaptedMinutes: number;
  adaptedKm: number;
  counterfactualCount: number;
  counterfactualSavedMinutes: number;
  counterfactualSavedKm: number;
  totalMinutes: number;
  totalKm: number;
  bonusMinutes: number;
  bonusKm: number;
}

export interface OnboardingDemoState {
  completed: boolean;
  studyOptIn: boolean;
  firstName: string;
  lastName: string;
  city: string;
  radiusKm: number;
  t0Completed: boolean;
}

export type QuietHoursWindow = '21:30 - 07:30' | '22:00 - 08:00' | 'off';

export interface NotificationPrefs {
  sosCloseFriends: boolean;
  sundayWrapUp: boolean;
  gentleSlotReminder: boolean;
  quietHours: QuietHoursWindow;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  sosCloseFriends: true,
  sundayWrapUp: true,
  gentleSlotReminder: false,
  quietHours: '21:30 - 07:30',
};

export interface ChallengeCountersState {
  axelEffortKm: number;
  priscaEffortKm: number;
  williamKm: number;
  extraCoopByPersona: Record<ActivePersonaId, number>;
}

export interface PrototypeStoreState {
  sessions: SessionRecord[];
  goals: GoalRecord[];
  routineSlots: RoutineSlot[];
  weekModes: Record<ActivePersonaId, WeekMode>;
  bodyMetrics: Record<ActivePersonaId, BodyMetricsTrack>;
  sosAlerts: SosAlertItem[];
  feedPosts: FeedPost[];
  bingoCells: BingoCell[];
  challengeCounters: ChallengeCountersState;
  customTags: string[];
  closeFriendIds: string[];
  joinedOutingIds: string[];
  commentPrivacy: CommentPrivacyMode;
  studyOptIn: boolean;
  socialInteractionsCount: number;
  onboardingDemo: OnboardingDemoState;
  notificationPrefs: NotificationPrefs;
}

export const STORE_STORAGE_KEY = 'myrte.prototype.v2.store';

export function syncDerivedGoals(state: PrototypeStoreState): PrototypeStoreState {
  const doneByPersona: Record<ActivePersonaId, number> = {
    axel: 0,
    prisca: 0,
    stephane: 0,
  };
  const doneStatuses = new Set<SessionStatus>([
    'completed_as_planned',
    'completed_plus',
    'completed_adapted',
  ]);
  for (const s of state.sessions) {
    if (s.inInitialContract && doneStatuses.has(s.status)) {
      doneByPersona[s.personaId] += 1;
    }
  }
  return {
    ...state,
    goals: state.goals.map((g) => {
      if (g.category !== 'regularity') return g;
      const syncedVal = doneByPersona[g.personaId];
      return {
        ...g,
        currentValue: syncedVal,
        historyPoints: g.historyPoints.map((pt, idx) =>
          idx === g.historyPoints.length - 1 ? { ...pt, value: syncedVal } : pt,
        ),
      };
    }),
  };
}

export function createInitialPrototypeStore(): PrototypeStoreState {
  return syncDerivedGoals({
    sessions: createInitialSessions(),
    goals: createInitialGoals(),
    routineSlots: createInitialRoutineSlots(),
    weekModes: {
      axel: 'normal',
      prisca: 'normal',
      stephane: 'normal',
    },
    bodyMetrics: createInitialBodyMetrics(),
    sosAlerts: createInitialSosAlerts(),
    feedPosts: INITIAL_FEED_POSTS,
    bingoCells: INITIAL_BINGO_CELLS,
    challengeCounters: {
      axelEffortKm: 21,
      priscaEffortKm: 44,
      williamKm: 8,
      extraCoopByPersona: { axel: 0, prisca: 0, stephane: 0 },
    },
    customTags: ['Sortie récup matin', 'Renfo bureau 15 min'],
    closeFriendIds: CIRCLE_MEMBERS.filter((m) => m.relation === 'close_friend').map((m) => m.id),
    joinedOutingIds: ['out-blablarun-luneville'],
    commentPrivacy: 'salon_convivial',
    studyOptIn: true,
    socialInteractionsCount: 14,
    onboardingDemo: {
      completed: false,
      studyOptIn: false,
      firstName: 'Camille',
      lastName: 'Laurent',
      city: 'Lunéville',
      radiusKm: 15,
      t0Completed: false,
    },
    notificationPrefs: { ...DEFAULT_NOTIFICATION_PREFS },
  });
}

export function computeWeeklyKpis(
  sessions: readonly SessionRecord[],
  weekMode: WeekMode,
  weekIndex?: 1 | 2 | 3 | 4,
): WeeklyKpiSummary {
  const scoped = weekIndex ? sessions.filter((s) => s.weekIndex === weekIndex) : sessions;
  const contractSessions = scoped.filter((s) => s.inInitialContract);
  const bonusSessions = scoped.filter((s) => !s.inInitialContract || s.isSpontaneousBonus);

  const completedDoneStatuses = new Set<SessionStatus>([
    'completed_as_planned',
    'completed_plus',
    'completed_adapted',
  ]);

  const completedCount = contractSessions.filter((s) => completedDoneStatuses.has(s.status)).length;
  const adaptedSessions = contractSessions.filter((s) => s.status === 'completed_adapted');
  const adaptedCount = adaptedSessions.length;
  const planBCount = contractSessions.filter(
    (s) => s.usedPlanB === true && completedDoneStatuses.has(s.status),
  ).length;
  const rescheduledCount = contractSessions.filter(
    (s) => Boolean(s.rescheduledAt) && completedDoneStatuses.has(s.status),
  ).length;
  const restCount = contractSessions.filter((s) => s.status === 'rest_decision').length;
  const cancelledCount = contractSessions.filter((s) => s.status === 'cancelled').length;
  const plannedRemainingCount = contractSessions.filter((s) => s.status === 'planned').length;

  const initialContractCount = contractSessions.length;
  let activeDenominator = contractSessions.filter((s) => s.status !== 'rest_decision').length;

  if (weekMode === 'pause') {
    activeDenominator = 0;
  } else if (weekMode === 'light' && activeDenominator > 1) {
    activeDenominator = Math.max(1, activeDenominator - 1);
  }

  const regularityInitialPct =
    initialContractCount > 0
      ? Math.min(100, Math.round((completedCount / initialContractCount) * 100))
      : null;

  const regularityActivePct =
    activeDenominator > 0
      ? Math.min(100, Math.round((completedCount / activeDenominator) * 100))
      : null;

  const adaptRatePct =
    activeDenominator > 0 ? Math.round((adaptedCount / activeDenominator) * 100) : 0;

  const adaptedMinutes = adaptedSessions.reduce((sum, s) => sum + s.actualMinutes, 0);
  const adaptedKm = Math.round(adaptedSessions.reduce((sum, s) => sum + s.actualKm, 0) * 10) / 10;

  const counterfactualSessions = adaptedSessions.filter((s) => s.counterfactualChecked === true);
  const counterfactualCount = counterfactualSessions.length;
  const counterfactualSavedMinutes = counterfactualSessions.reduce(
    (sum, s) => sum + s.actualMinutes,
    0,
  );
  const counterfactualSavedKm =
    Math.round(counterfactualSessions.reduce((sum, s) => sum + s.actualKm, 0) * 10) / 10;

  const doneBonusSessions = bonusSessions.filter((s) => completedDoneStatuses.has(s.status));
  const bonusMinutes = doneBonusSessions.reduce((sum, s) => sum + s.actualMinutes, 0);
  const bonusKm = Math.round(doneBonusSessions.reduce((sum, s) => sum + s.actualKm, 0) * 10) / 10;

  const allDone = scoped.filter((s) => completedDoneStatuses.has(s.status));
  const totalMinutes = allDone.reduce((sum, s) => sum + s.actualMinutes, 0);
  const totalKm = Math.round(allDone.reduce((sum, s) => sum + s.actualKm, 0) * 10) / 10;

  return {
    initialContractCount,
    activeDenominator,
    completedCount,
    adaptedCount,
    planBCount,
    rescheduledCount,
    restCount,
    cancelledCount,
    plannedRemainingCount,
    bonusCount: doneBonusSessions.length,
    regularityActivePct,
    regularityInitialPct,
    adaptRatePct,
    adaptedMinutes,
    adaptedKm,
    counterfactualCount,
    counterfactualSavedMinutes,
    counterfactualSavedKm,
    totalMinutes,
    totalKm,
    bonusMinutes,
    bonusKm,
  };
}

export function validateSessionAsPlanned(
  state: PrototypeStoreState,
  sessionId: string,
  feelingScale?: number,
): PrototypeStoreState {
  return syncDerivedGoals({
    ...state,
    sessions: state.sessions.map((s) =>
      s.id === sessionId
        ? {
            ...s,
            status: 'completed_as_planned',
            obstacle: 'none',
            actualMinutes: s.plannedMinutes,
            actualKm: s.plannedKm,
            actualElevationM: s.plannedElevationM,
            ...(feelingScale !== undefined ? { feelingScale } : {}),
          }
        : s,
    ),
  });
}

export function revertSessionToPlanned(
  state: PrototypeStoreState,
  sessionId: string,
): PrototypeStoreState {
  const seedById = new Map(createInitialSessions().map((item) => [item.id, item]));
  return syncDerivedGoals({
    ...state,
    sessions: state.sessions.map((s) => {
      if (s.id !== sessionId) return s;
      const seed = seedById.get(s.id);
      const next: SessionRecord = {
        ...s,
        title: seed ? seed.title : s.title,
        dayLabel: seed ? seed.dayLabel : s.dayLabel.replace(' (Plan B)', ''),
        status: 'planned',
        obstacle: 'none',
        actualMinutes: 0,
        actualKm: 0,
        actualElevationM: 0,
      };
      delete next.usedPlanB;
      delete next.adaptationType;
      delete next.counterfactualChecked;
      delete next.feelingScale;
      delete next.rescheduledAt;
      return next;
    }),
  });
}

export function validateSessionPlus(
  state: PrototypeStoreState,
  sessionId: string,
  payload: {
    actualMinutes: number;
    actualKm: number;
    actualElevationM?: number;
    feelingScale?: number;
    updateRoutineDefault?: boolean;
  },
): PrototypeStoreState {
  const target = state.sessions.find((s) => s.id === sessionId);
  const nextSessions = state.sessions.map((s) =>
    s.id === sessionId
      ? {
          ...s,
          status: 'completed_plus' as const,
          obstacle: 'none' as const,
          actualMinutes: Math.max(1, payload.actualMinutes),
          actualKm: Math.max(0, payload.actualKm),
          actualElevationM: payload.actualElevationM ?? s.plannedElevationM,
          ...(payload.feelingScale !== undefined ? { feelingScale: payload.feelingScale } : {}),
        }
      : s,
  );

  const nextSlots =
    payload.updateRoutineDefault && target
      ? state.routineSlots.map((slot) =>
          slot.personaId === target.personaId && slot.sportId === target.sportId
            ? {
                ...slot,
                plannedMinutes: Math.max(1, payload.actualMinutes),
                plannedKm: Math.max(0, payload.actualKm),
              }
            : slot,
        )
      : state.routineSlots;

  return syncDerivedGoals({
    ...state,
    sessions: nextSessions,
    routineSlots: nextSlots,
  });
}

export function adaptSession(
  state: PrototypeStoreState,
  sessionId: string,
  payload: {
    obstacle: Exclude<ObstacleKind, 'none'>;
    adaptationType: AdaptationType;
    counterfactualChecked: boolean;
    actualMinutes: number;
    actualKm: number;
    feelingScale?: number;
  },
): PrototypeStoreState {
  return syncDerivedGoals({
    ...state,
    sessions: state.sessions.map((s) =>
      s.id === sessionId
        ? {
            ...s,
            status: 'completed_adapted',
            obstacle: payload.obstacle,
            adaptationType: payload.adaptationType,
            counterfactualChecked: payload.counterfactualChecked,
            actualMinutes: Math.max(5, payload.actualMinutes),
            actualKm: Math.max(0, payload.actualKm),
            ...(payload.feelingScale !== undefined ? { feelingScale: payload.feelingScale } : {}),
          }
        : s,
    ),
  });
}

export function activatePlanB(
  state: PrototypeStoreState,
  sessionId: string,
  markDoneNow = true,
  obstacle: Exclude<ObstacleKind, 'none'> = 'work_time',
): PrototypeStoreState {
  const timestamp = new Date().toISOString();
  return syncDerivedGoals({
    ...state,
    sessions: state.sessions.map((s) => {
      if (s.id !== sessionId) return s;
      const reducedMin = Math.max(20, Math.round(s.plannedMinutes * 0.65));
      const reducedKm = s.plannedKm > 0 ? Math.round(s.plannedKm * 0.65 * 10) / 10 : 0;
      return {
        ...s,
        title: `Plan B · ${s.planBDescription}`,
        dayLabel: `${s.dayLabel.replace(' (Plan B)', '')} (Plan B)`,
        usedPlanB: true,
        rescheduledAt: timestamp,
        obstacle,
        adaptationType: 'plan_b',
        status: markDoneNow ? 'completed_adapted' : 'planned',
        counterfactualChecked: markDoneNow,
        actualMinutes: markDoneNow ? reducedMin : 0,
        actualKm: markDoneNow ? reducedKm : 0,
      };
    }),
  });
}

export function rescheduleSession(
  state: PrototypeStoreState,
  sessionId: string,
  newDayLabel: string,
): PrototypeStoreState {
  const timestamp = new Date().toISOString();
  return {
    ...state,
    sessions: state.sessions.map((s) =>
      s.id === sessionId
        ? {
            ...s,
            dayLabel: newDayLabel,
            rescheduledAt: timestamp,
            adaptationType: 'rescheduled',
            isToday: false,
          }
        : s,
    ),
  };
}

export function markSessionRestOrCancel(
  state: PrototypeStoreState,
  sessionId: string,
  status: 'rest_decision' | 'cancelled',
  obstacle: ObstacleKind,
): PrototypeStoreState {
  return syncDerivedGoals({
    ...state,
    sessions: state.sessions.map((s) =>
      s.id === sessionId
        ? {
            ...s,
            status,
            obstacle,
            actualMinutes: 0,
            actualKm: 0,
            actualElevationM: 0,
          }
        : s,
    ),
  });
}

export function updateSessionFeeling(
  state: PrototypeStoreState,
  sessionId: string,
  feelingScale: number,
): PrototypeStoreState {
  return {
    ...state,
    sessions: state.sessions.map((s) => (s.id === sessionId ? { ...s, feelingScale } : s)),
  };
}

export function addSundaySession(
  state: PrototypeStoreState,
  personaId: ActivePersonaId,
  mode: 'replace' | 'spontaneous',
  input: {
    sportId: SportId;
    sportLabel: string;
    title: string;
    minutes: number;
    km: number;
    targetSessionIdToReplace?: string;
    counterfactualChecked?: boolean;
  },
): PrototypeStoreState {
  if (mode === 'replace' && input.targetSessionIdToReplace) {
    return syncDerivedGoals({
      ...state,
      sessions: state.sessions.map((s) =>
        s.id === input.targetSessionIdToReplace
          ? {
              ...s,
              sportId: input.sportId,
              sportLabel: input.sportLabel,
              title: `${input.title} (Remplacement dimanche)`,
              status: 'completed_adapted',
              obstacle: s.obstacle === 'none' ? 'unexpected' : s.obstacle,
              adaptationType: 'sunday_replacement',
              counterfactualChecked: input.counterfactualChecked ?? true,
              actualMinutes: Math.max(5, input.minutes),
              actualKm: Math.max(0, input.km),
            }
          : s,
      ),
    });
  }

  const bonusSession: SessionRecord = {
    id: `bonus-${Date.now().toString(36)}`,
    personaId,
    weekIndex: 4,
    dayLabel: 'Dimanche (Bonus)',
    timeCueLabel: 'Libre',
    sportId: input.sportId,
    sportLabel: input.sportLabel,
    title: input.title,
    tag: 'Séance bonus',
    socialContext: 'solo',
    plannedMinutes: Math.max(5, input.minutes),
    plannedKm: Math.max(0, input.km),
    plannedElevationM: 0,
    planBDescription: 'Sortie libre',
    guideId: 'progressivity',
    status: 'completed_as_planned',
    isSpontaneousBonus: true,
    inInitialContract: false,
    obstacle: 'none',
    actualMinutes: Math.max(5, input.minutes),
    actualKm: Math.max(0, input.km),
    actualElevationM: 0,
    feelingScale: 4,
  };

  return {
    ...state,
    sessions: [...state.sessions, bonusSession],
  };
}

export function setWeekMode(
  state: PrototypeStoreState,
  personaId: ActivePersonaId,
  mode: WeekMode,
): PrototypeStoreState {
  return {
    ...state,
    weekModes: {
      ...state.weekModes,
      [personaId]: mode,
    },
  };
}

export function triggerUserSos(
  state: PrototypeStoreState,
  senderName: string,
  sessionTitle: string,
  message: string,
): PrototypeStoreState {
  const newAlert: SosAlertItem = {
    id: `sos-${Date.now().toString(36)}`,
    senderName,
    senderRole: 'Moi → Amis proches',
    timeLabel: 'À l’instant',
    message: message.trim(),
    sessionTitle,
    boostedByMe: false,
  };
  return {
    ...state,
    sosAlerts: [newAlert, ...state.sosAlerts],
    socialInteractionsCount: state.socialInteractionsCount + 1,
  };
}

export function sendSosBoostToMember(
  state: PrototypeStoreState,
  sosId: string,
  replyText: string,
): PrototypeStoreState {
  const trimmed = replyText.trim();
  if (!trimmed) return state;
  return {
    ...state,
    sosAlerts: state.sosAlerts.map((item) =>
      item.id === sosId ? { ...item, boostedByMe: true, boostReply: trimmed } : item,
    ),
    socialInteractionsCount: state.socialInteractionsCount + 1,
  };
}

export function addGoal(
  state: PrototypeStoreState,
  goal: Omit<GoalRecord, 'id' | 'historyPoints'>,
): PrototypeStoreState {
  const next: GoalRecord = {
    ...goal,
    id: `goal-${Date.now().toString(36)}`,
    historyPoints: [
      { label: 'J0', value: goal.currentValue },
      { label: 'J14', value: goal.currentValue },
      { label: 'J28', value: goal.currentValue },
    ],
  };
  return {
    ...state,
    goals: [...state.goals, next],
  };
}

export function updateGoalProgress(
  state: PrototypeStoreState,
  goalId: string,
  nextValue: number,
): PrototypeStoreState {
  return {
    ...state,
    goals: state.goals.map((g) => {
      if (g.id !== goalId) return g;
      const clamped = Math.max(0, nextValue);
      return {
        ...g,
        currentValue: clamped,
        historyPoints: g.historyPoints.map((pt, idx) =>
          idx === g.historyPoints.length - 1 ? { ...pt, value: clamped } : pt,
        ),
      };
    }),
  };
}

export function updateGoalVisibility(
  state: PrototypeStoreState,
  goalId: string,
  visibility: GoalRecord['visibility'],
): PrototypeStoreState {
  return {
    ...state,
    goals: state.goals.map((g) => (g.id === goalId ? { ...g, visibility } : g)),
  };
}

export function deleteGoal(state: PrototypeStoreState, goalId: string): PrototypeStoreState {
  return {
    ...state,
    goals: state.goals.filter((g) => g.id !== goalId),
  };
}

export function addRoutineSlot(
  state: PrototypeStoreState,
  slot: Omit<RoutineSlot, 'id'>,
  alsoAddToWeek4 = true,
): PrototypeStoreState {
  const id = `rt-${Date.now().toString(36)}`;
  const next: RoutineSlot = {
    ...slot,
    id,
  };

  const nextSessions = alsoAddToWeek4
    ? [
        ...state.sessions,
        {
          id: `sess-${id}`,
          personaId: slot.personaId,
          weekIndex: 4 as const,
          dayLabel: slot.dayLabel,
          timeCueLabel:
            slot.timeCue === 'fixed_time' && slot.fixedTime
              ? `${slot.fixedTime} · Heure fixe`
              : slot.timeCue === 'noon'
                ? 'Pause midi'
                : slot.timeCue === 'morning'
                  ? 'Matin'
                  : 'Après le travail',
          sportId: slot.sportId,
          sportLabel: slot.sportLabel,
          title: slot.title,
          tag: slot.tag,
          socialContext: slot.socialContext,
          plannedMinutes: slot.plannedMinutes,
          plannedKm: slot.plannedKm,
          plannedElevationM: slot.plannedElevationM,
          planBDescription: slot.planBDescription,
          guideId: SPORTS_CATALOG.find((sp) => sp.id === slot.sportId)?.guideId ?? 'progressivity',
          status: 'planned' as const,
          inInitialContract: true,
          obstacle: 'none' as const,
          actualMinutes: 0,
          actualKm: 0,
          actualElevationM: 0,
        },
      ]
    : state.sessions;

  return {
    ...state,
    routineSlots: [...state.routineSlots, next],
    sessions: nextSessions,
  };
}

export function updateRoutineSlot(
  state: PrototypeStoreState,
  slotId: string,
  patch: Partial<RoutineSlot>,
): PrototypeStoreState {
  return {
    ...state,
    routineSlots: state.routineSlots.map((s) => (s.id === slotId ? { ...s, ...patch } : s)),
  };
}

export function deleteRoutineSlot(state: PrototypeStoreState, slotId: string): PrototypeStoreState {
  return {
    ...state,
    routineSlots: state.routineSlots.filter((s) => s.id !== slotId),
  };
}

export function addCustomTag(state: PrototypeStoreState, rawTag: string): PrototypeStoreState {
  const trimmed = rawTag.trim();
  if (!trimmed || state.customTags.includes(trimmed)) return state;
  return {
    ...state,
    customTags: [...state.customTags, trimmed],
  };
}

export function togglePrivateBodyMetrics(
  state: PrototypeStoreState,
  personaId: ActivePersonaId,
): PrototypeStoreState {
  const current = state.bodyMetrics[personaId];
  return {
    ...state,
    bodyMetrics: {
      ...state.bodyMetrics,
      [personaId]: {
        ...current,
        showPrivateMetrics: !current.showPrivateMetrics,
      },
    },
  };
}

export function joinOutingInRoutine(
  state: PrototypeStoreState,
  personaId: ActivePersonaId,
  outing: {
    id: string;
    title: string;
    dayLabel: string;
    fixedTime: string;
    sportId: SportId;
    sportLabel: string;
    minutes: number;
    km: number;
    socialContext: SocialContextMode;
  },
): PrototypeStoreState {
  if (state.joinedOutingIds.includes(outing.id)) return state;

  const newSlot: RoutineSlot = {
    id: `rt-outing-${outing.id}`,
    personaId,
    planningMode: 'fixed_day',
    dayLabel: outing.dayLabel,
    timeCue: 'fixed_time',
    fixedTime: outing.fixedTime,
    sportId: outing.sportId,
    sportLabel: outing.sportLabel,
    title: outing.title,
    tag: 'Blablarun / Sortie sociale',
    plannedMinutes: outing.minutes,
    plannedKm: outing.km,
    plannedElevationM: 0,
    socialContext: outing.socialContext,
    planBDescription: 'Footing EF 30 min en solo autour de chez moi',
  };

  const newSession: SessionRecord = {
    id: `sess-outing-${outing.id}-${Date.now().toString(36)}`,
    personaId,
    weekIndex: 4,
    dayLabel: outing.dayLabel,
    timeCueLabel: `${outing.fixedTime} · Sortie collective`,
    sportId: outing.sportId,
    sportLabel: outing.sportLabel,
    title: outing.title,
    tag: 'Blablarun / Sortie sociale',
    socialContext: outing.socialContext,
    plannedMinutes: outing.minutes,
    plannedKm: outing.km,
    plannedElevationM: 0,
    planBDescription: 'Footing EF 30 min en solo',
    guideId: 'blablarun',
    status: 'planned',
    inInitialContract: true,
    obstacle: 'none',
    actualMinutes: 0,
    actualKm: 0,
    actualElevationM: 0,
  };

  return {
    ...state,
    joinedOutingIds: [...state.joinedOutingIds, outing.id],
    routineSlots: [...state.routineSlots, newSlot],
    sessions: [...state.sessions, newSession],
    socialInteractionsCount: state.socialInteractionsCount + 1,
  };
}

export function publishStoryCardToFeed(
  state: PrototypeStoreState,
  personaId: ActivePersonaId,
  input: {
    title: string;
    summary: string;
    badge: string;
    visibility?: 'friends' | 'close_friends';
  },
): PrototypeStoreState {
  const authorName =
    personaId === 'prisca' ? 'Prisca M.' : personaId === 'stephane' ? 'Stéphane S.' : 'Axel M.';
  const post: FeedPost = {
    id: `story-${Date.now().toString(36)}`,
    authorId: personaId,
    authorName,
    authorBadge: input.badge,
    visibility: input.visibility ?? 'friends',
    postKind: 'session',
    title: input.title,
    summary: input.summary,
    timeLabel: 'À l’instant · Carte partagée',
    reactions: { motivate: 0, solid: 0, adapted: 0, cap: 0 },
    comments: [],
  };
  return {
    ...state,
    feedPosts: [post, ...state.feedPosts],
    socialInteractionsCount: state.socialInteractionsCount + 1,
  };
}

export function addFeedPost(state: PrototypeStoreState, post: FeedPost): PrototypeStoreState {
  return {
    ...state,
    feedPosts: [post, ...state.feedPosts],
    socialInteractionsCount: state.socialInteractionsCount + 1,
  };
}

export function toggleFeedReaction(
  state: PrototypeStoreState,
  postId: string,
  kind: ReactionKind,
): PrototypeStoreState {
  return {
    ...state,
    feedPosts: state.feedPosts.map((post) => {
      if (post.id !== postId) return post;
      const alreadySame = post.myReaction === kind;
      const nextReactions = { ...post.reactions };
      if (post.myReaction) {
        nextReactions[post.myReaction] = Math.max(0, nextReactions[post.myReaction] - 1);
      }
      if (!alreadySame) {
        nextReactions[kind] += 1;
      }
      const { myReaction: _removed, ...withoutReaction } = post;
      return {
        ...withoutReaction,
        reactions: nextReactions,
        ...(alreadySame ? {} : { myReaction: kind }),
      };
    }),
    socialInteractionsCount: state.socialInteractionsCount + 1,
  };
}

export function addFeedComment(
  state: PrototypeStoreState,
  postId: string,
  comment: { authorId: string; authorName: string; text: string; isPrivateForAuthor: boolean },
): PrototypeStoreState {
  return {
    ...state,
    feedPosts: state.feedPosts.map((p) =>
      p.id === postId
        ? {
            ...p,
            comments: [
              ...p.comments,
              {
                id: `com-${Date.now().toString(36)}`,
                ...comment,
              },
            ],
          }
        : p,
    ),
    socialInteractionsCount: state.socialInteractionsCount + 1,
  };
}

export function toggleBingoCell(state: PrototypeStoreState, cellId: string): PrototypeStoreState {
  return {
    ...state,
    bingoCells: state.bingoCells.map((c) =>
      c.id === cellId ? { ...c, completed: !c.completed } : c,
    ),
  };
}

export function incrementRelativeEffort(
  state: PrototypeStoreState,
  who: 'axel' | 'prisca',
  deltaKm: number,
): PrototypeStoreState {
  return {
    ...state,
    challengeCounters: {
      ...state.challengeCounters,
      ...(who === 'axel'
        ? { axelEffortKm: state.challengeCounters.axelEffortKm + deltaKm }
        : { priscaEffortKm: state.challengeCounters.priscaEffortKm + deltaKm }),
    },
  };
}

export function incrementAxelPullups(state: PrototypeStoreState): PrototypeStoreState {
  return {
    ...state,
    goals: state.goals.map((g) => {
      if (g.id !== 'goal-axel-pullups') return g;
      const nextVal = Math.min(g.targetValue, g.currentValue + 1);
      return {
        ...g,
        currentValue: nextVal,
        historyPoints: g.historyPoints.map((pt, idx) =>
          idx === g.historyPoints.length - 1 ? { ...pt, value: nextVal } : pt,
        ),
      };
    }),
  };
}

export function incrementWilliamCap(state: PrototypeStoreState): PrototypeStoreState {
  return {
    ...state,
    challengeCounters: {
      ...state.challengeCounters,
      williamKm: Math.min(10, state.challengeCounters.williamKm + 1),
    },
  };
}

export function addCoopStone(
  state: PrototypeStoreState,
  personaId: ActivePersonaId,
): PrototypeStoreState {
  return {
    ...state,
    challengeCounters: {
      ...state.challengeCounters,
      extraCoopByPersona: {
        ...state.challengeCounters.extraCoopByPersona,
        [personaId]: (state.challengeCounters.extraCoopByPersona[personaId] ?? 0) + 1,
      },
    },
    socialInteractionsCount: state.socialInteractionsCount + 1,
  };
}

function getDefaultStoreStorage(override?: StorageLike | null): StorageLike | null {
  if (override !== undefined) return override;
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
    return globalThis.localStorage;
  }
  return null;
}

export function loadPrototypeStore(storage?: StorageLike | null): PrototypeStoreState {
  const defaults = createInitialPrototypeStore();
  const store = getDefaultStoreStorage(storage);
  if (!store) return defaults;

  try {
    const raw = store.getItem(STORE_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PrototypeStoreState>;
    if (!Array.isArray(parsed.sessions) || !Array.isArray(parsed.goals)) {
      return defaults;
    }
    const sanitizeFeedPosts = (posts: FeedPost[]): FeedPost[] =>
      posts.map((post) => ({
        ...post,
        comments: Array.isArray(post.comments)
          ? post.comments.map((comment) => ({
              ...comment,
              text: comment.text.replace(/^Mot personnel \(cadenas\)\s*:\s*m/i, 'M'),
            }))
          : [],
      }));

    const sanitizeSosAlerts = (alerts: SosAlertItem[]): SosAlertItem[] =>
      alerts.map((alert) => ({
        ...alert,
        message: alert.message.replace(
          'sortir faire 45 min ce soir',
          'sortir faire 40 min ce soir',
        ),
      }));

    const merged: PrototypeStoreState = {
      ...defaults,
      ...parsed,
      sosAlerts: sanitizeSosAlerts(
        Array.isArray(parsed.sosAlerts) ? parsed.sosAlerts : defaults.sosAlerts,
      ),
      feedPosts: sanitizeFeedPosts(
        Array.isArray(parsed.feedPosts) ? parsed.feedPosts : defaults.feedPosts,
      ),
      bingoCells: Array.isArray(parsed.bingoCells) ? parsed.bingoCells : defaults.bingoCells,
      challengeCounters:
        parsed.challengeCounters && typeof parsed.challengeCounters === 'object'
          ? {
              ...defaults.challengeCounters,
              ...parsed.challengeCounters,
              extraCoopByPersona: {
                ...defaults.challengeCounters.extraCoopByPersona,
                ...(parsed.challengeCounters.extraCoopByPersona ?? {}),
              },
            }
          : defaults.challengeCounters,
      notificationPrefs:
        parsed.notificationPrefs && typeof parsed.notificationPrefs === 'object'
          ? {
              ...DEFAULT_NOTIFICATION_PREFS,
              ...parsed.notificationPrefs,
            }
          : { ...DEFAULT_NOTIFICATION_PREFS },
    };
    return syncDerivedGoals(merged);
  } catch {
    return defaults;
  }
}

export function savePrototypeStore(state: PrototypeStoreState, storage?: StorageLike | null): void {
  const store = getDefaultStoreStorage(storage);
  if (!store) return;
  try {
    store.setItem(STORE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in prototype preview
  }
}
