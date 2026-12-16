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
  type CircleMemberSeed,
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
  INITIAL_FRIEND_REQUESTS,
  type CustomChallengeItem,
  type FeedPost,
  type FriendRequestItem,
  type ReactionKind,
  type RelationOverride,
} from '../data/social-seed';
import type { BingoCell, LocalOuting } from '../social/challenge-scoring';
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
  webPushEnabled: boolean;
  sosCloseFriends: boolean;
  sundayWrapUp: boolean;
  gentleSlotReminder: boolean;
  quietHours: QuietHoursWindow;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  webPushEnabled: false,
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

export interface AuthDemoState {
  status: 'signed_in' | 'signed_out' | 'account_deleted';
  email: string;
  deletedAt?: string;
  lastPasswordChangedAt?: string;
  hasUnsyncedDrafts: boolean;
}

export interface OfflineDemoState {
  simulatedOffline: boolean;
  pendingSyncCount: number;
  lastSyncedAt: string;
}

export interface ProfileIdentityState {
  firstName: string;
  lastName: string;
  handle: string;
  city: string;
  radiusKm: number;
  avatarDataUrl?: string;
  favoriteSports: SportId[];
  whyText: string;
  weeklyReviewMoment: string;
}

export interface EmailPrefsState {
  authSecurity: true;
  circleInvites: boolean;
  studyMilestones: boolean;
  feedbackReceipt: boolean;
}

export interface PrivacyDefaultsState {
  defaultVisibility: 'private' | 'close_friends' | 'friends';
  friendsCanSeeSessions: boolean;
  friendsCanSeeGoals: boolean;
  friendsCanSeePlanB: boolean;
  closeFriendsCanSeeSessions: boolean;
  closeFriendsCanSeeGoals: boolean;
  closeFriendsCanSeePlanB: boolean;
  closeFriendsCanReceiveSos: boolean;
}

export type StudyStatus = 'active' | 'withdrawn' | 'not_enrolled';

export interface StudyWithdrawalRecord {
  withdrawnAt: string;
  dataChoice: 'purge_before_publication' | 'keep_anonymized';
  reason?: string;
}

export interface PersonaStudyState {
  optIn: boolean;
  status: StudyStatus;
  withdrawalRecord?: StudyWithdrawalRecord;
}

export interface T0Submission {
  submittedAt: string;
  ageBand: string;
  gender: string;
  sportSituation: string;
  rhythm4Weeks: string;
  habitualObstacles: string[];
  voletA: Record<string, number>;
  b1Note: number;
  b2Note?: number;
  b3Note?: number;
  privateWeightKg?: string;
}

export interface J14Submission {
  submittedAt: string;
  voletA: Record<string, number>;
  b1Score: number;
  b2Score?: number;
  b3Score?: number;
  c1Load: number;
  c2aPlanB: string;
  c2bGuides: string;
  c3SocialEffect: Record<string, string>;
  c4Pressure: number;
  c5OpenNote: string;
}

export interface J28Submission {
  submittedAt: string;
  voletA: Record<string, number>;
  b1Score?: number;
  c1Load?: number;
  c2aPlanB?: string;
  c2bGuides?: string;
  c4Pressure?: number;
  d1Global: number;
  d2Choice: string;
  d2Story: string;
  d3AdjustedRoutine: 'no' | 'yes';
  d3Detail: string;
  d4aMap: Record<string, string>;
  d4bMap: Record<string, string>;
  d4PressureAlert: boolean;
  d5FavoriteFeature: string;
  d5MainImprovement: string;
}

export interface J42Submission {
  submittedAt: string;
  voletA?: Record<string, number>;
  b1Score: number;
  c1Load: number;
  c2aPlanB: string;
  c2bGuides: string;
  c4Pressure?: number;
  openNote: string;
}

export interface VoletESubmission {
  submittedAt: string;
  selectedReasons: string[];
  reasonOtherText: string;
}

export interface QuestionnairesStoreState {
  t0?: T0Submission;
  j14?: J14Submission;
  j28?: J28Submission;
  j42?: J42Submission;
  voletE?: VoletESubmission;
  deferredUntil?: string;
  bodyMetricsConsentByPersona: Record<ActivePersonaId, boolean>;
}

export interface WeeklyReviewEntry {
  id: string;
  weekLabel: string;
  whatHelped: string;
  whatComplicated: string;
  wantsChange: 'yes' | 'no' | 'unsure';
  updatedAt: string;
}

export const DEFAULT_EMAIL_PREFS: EmailPrefsState = {
  authSecurity: true,
  circleInvites: true,
  studyMilestones: true,
  feedbackReceipt: true,
};

export const DEFAULT_PRIVACY_DEFAULTS: PrivacyDefaultsState = {
  defaultVisibility: 'friends',
  friendsCanSeeSessions: true,
  friendsCanSeeGoals: true,
  friendsCanSeePlanB: false,
  closeFriendsCanSeeSessions: true,
  closeFriendsCanSeeGoals: true,
  closeFriendsCanSeePlanB: true,
  closeFriendsCanReceiveSos: true,
};

export function createInitialProfileOverrides(): Record<ActivePersonaId, ProfileIdentityState> {
  return {
    axel: {
      firstName: 'Axel',
      lastName: 'Momper',
      handle: 'axel.m',
      city: 'Lunéville',
      radiusKm: 15,
      favoriteSports: ['running', 'trail', 'strength'],
      whyText: 'Garder mon élan physique même les semaines chargées.',
      weeklyReviewMoment: 'Dimanche 19:00',
    },
    prisca: {
      firstName: 'Prisca',
      lastName: 'Meliere',
      handle: 'prisca.m',
      city: 'Lunéville',
      radiusKm: 10,
      favoriteSports: ['running', 'walking'],
      whyText: 'Courir sans pression de chrono avec mes proches.',
      weeklyReviewMoment: 'Dimanche 18:30',
    },
    stephane: {
      firstName: 'Stéphane',
      lastName: 'Santos',
      handle: 'stephane.s',
      city: 'Nancy',
      radiusKm: 10,
      favoriteSports: ['running', 'strength'],
      whyText: 'Relâcher la pression du travail avec des créneaux réalistes.',
      weeklyReviewMoment: 'Dimanche 20:00',
    },
    new_user: {
      firstName: 'Camille',
      lastName: 'Laurent',
      handle: 'camille.l',
      city: 'Lunéville',
      radiusKm: 15,
      favoriteSports: ['running', 'walking'],
      whyText: '',
      weeklyReviewMoment: 'Dimanche 19:00',
    },
  };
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
  authDemo: AuthDemoState;
  offlineDemo: OfflineDemoState;
  profileOverrides: Record<ActivePersonaId, ProfileIdentityState>;
  emailPrefs: EmailPrefsState;
  privacyDefaults: PrivacyDefaultsState;
  studyStatus: StudyStatus;
  studyWithdrawalRecord?: StudyWithdrawalRecord;
  studyByPersona: Record<ActivePersonaId, PersonaStudyState>;
  questionnaires: QuestionnairesStoreState;
  weeklyReviews: Record<ActivePersonaId, WeeklyReviewEntry[]>;
  trendVotes: Record<string, 'relevant' | 'not_relevant' | 'unsure'>;
  friendRequests: FriendRequestItem[];
  acceptedExternalFriends: CircleMemberSeed[];
  pendingCloseFriendIds: string[];
  removedFriendIds: string[];
  blockedMemberIds: string[];
  relationOverrides: Record<string, RelationOverride>;
  customChallenges: CustomChallengeItem[];
  customOutings: LocalOuting[];
  reportedPostIds: string[];
}

export const STORE_STORAGE_KEY = 'myrte.prototype.v2.store';

export function syncDerivedGoals(state: PrototypeStoreState): PrototypeStoreState {
  const doneByPersona: Record<ActivePersonaId, number> = {
    axel: 0,
    prisca: 0,
    stephane: 0,
    new_user: 0,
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
      new_user: 'normal',
    },
    bodyMetrics: createInitialBodyMetrics(),
    sosAlerts: createInitialSosAlerts(),
    feedPosts: INITIAL_FEED_POSTS,
    bingoCells: INITIAL_BINGO_CELLS,
    challengeCounters: {
      axelEffortKm: 21,
      priscaEffortKm: 44,
      williamKm: 8,
      extraCoopByPersona: { axel: 0, prisca: 0, stephane: 0, new_user: 0 },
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
    authDemo: {
      status: 'signed_in',
      email: '',
      hasUnsyncedDrafts: false,
    },
    offlineDemo: {
      simulatedOffline: false,
      pendingSyncCount: 0,
      lastSyncedAt: new Date().toISOString(),
    },
    profileOverrides: createInitialProfileOverrides(),
    emailPrefs: { ...DEFAULT_EMAIL_PREFS },
    privacyDefaults: { ...DEFAULT_PRIVACY_DEFAULTS },
    studyStatus: 'active',
    studyByPersona: {
      axel: { optIn: true, status: 'active' },
      prisca: { optIn: true, status: 'active' },
      stephane: { optIn: true, status: 'active' },
      new_user: { optIn: false, status: 'not_enrolled' },
    },
    questionnaires: {
      bodyMetricsConsentByPersona: { axel: true, prisca: false, stephane: false, new_user: false },
    },
    weeklyReviews: {
      axel: [
        {
          id: 'wr-axel-s4',
          weekLabel: 'Semaine S4',
          whatHelped: 'Préparer le Plan B maison de 20 min a évité de sauter le lundi.',
          whatComplicated: 'Réunion tardive le mercredi soir.',
          wantsChange: 'no',
          updatedAt: '2026-12-03T18:30:00.000Z',
        },
      ],
      prisca: [],
      stephane: [],
      new_user: [],
    },
    trendVotes: {},
    friendRequests: INITIAL_FRIEND_REQUESTS,
    acceptedExternalFriends: [],
    pendingCloseFriendIds: [],
    removedFriendIds: [],
    blockedMemberIds: [],
    relationOverrides: {},
    customChallenges: [],
    customOutings: [],
    reportedPostIds: [],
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
  senderId: ActivePersonaId,
  senderName: string,
  sessionTitle: string,
  message: string,
): PrototypeStoreState {
  const newAlert: SosAlertItem = {
    id: `sos-${Date.now().toString(36)}`,
    senderId,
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
  const updated = {
    ...state,
    goals: [...state.goals, next],
  };
  return goal.category === 'regularity' ? syncDerivedGoals(updated) : updated;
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
  const profile = state.profileOverrides[personaId];
  const lastInitial = profile.lastName.trim().slice(0, 1);
  const authorName = lastInitial ? `${profile.firstName} ${lastInitial}.` : profile.firstName;
  const fallbackVis: 'friends' | 'close_friends' =
    state.privacyDefaults.defaultVisibility === 'close_friends' ? 'close_friends' : 'friends';
  const post: FeedPost = {
    id: `story-${Date.now().toString(36)}`,
    authorId: personaId,
    authorName,
    authorBadge: input.badge,
    visibility: input.visibility ?? fallbackVis,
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

export function getPersonaStudy(
  state: PrototypeStoreState,
  personaId: ActivePersonaId,
): PersonaStudyState {
  return (
    state.studyByPersona?.[personaId] ?? {
      optIn: state.studyOptIn,
      status: state.studyStatus,
      ...(state.studyWithdrawalRecord ? { withdrawalRecord: state.studyWithdrawalRecord } : {}),
    }
  );
}

export function setPersonaStudyEnrollment(
  state: PrototypeStoreState,
  personaId: ActivePersonaId,
  optIn: boolean,
): PrototypeStoreState {
  const nextPersonaState: PersonaStudyState = optIn
    ? { optIn: true, status: 'active' }
    : { optIn: false, status: 'not_enrolled' };
  return {
    ...state,
    ...(personaId === 'axel'
      ? { studyOptIn: nextPersonaState.optIn, studyStatus: nextPersonaState.status }
      : {}),
    studyByPersona: {
      ...state.studyByPersona,
      [personaId]: nextPersonaState,
    },
  };
}

export function withdrawFromStudy(
  state: PrototypeStoreState,
  dataChoice: StudyWithdrawalRecord['dataChoice'],
  reason?: string,
  personaId: ActivePersonaId = 'axel',
): PrototypeStoreState {
  const cleanReason = reason?.trim();
  const record: StudyWithdrawalRecord = {
    withdrawnAt: new Date().toISOString(),
    dataChoice,
    ...(cleanReason ? { reason: cleanReason } : {}),
  };
  return {
    ...state,
    studyOptIn: false,
    studyStatus: 'withdrawn',
    studyWithdrawalRecord: record,
    studyByPersona: {
      ...state.studyByPersona,
      [personaId]: {
        optIn: false,
        status: 'withdrawn',
        withdrawalRecord: record,
      },
    },
    questionnaires:
      dataChoice === 'purge_before_publication'
        ? {
            bodyMetricsConsentByPersona: state.questionnaires.bodyMetricsConsentByPersona,
          }
        : state.questionnaires,
  };
}

export function reEnrollInStudy(
  state: PrototypeStoreState,
  personaId: ActivePersonaId = 'axel',
): PrototypeStoreState {
  const next = {
    ...state,
    studyOptIn: true,
    studyStatus: 'active' as const,
    studyByPersona: {
      ...state.studyByPersona,
      [personaId]: { optIn: true, status: 'active' as const },
    },
  };
  delete next.studyWithdrawalRecord;
  return next;
}

export function signOutDemo(state: PrototypeStoreState): PrototypeStoreState {
  return {
    ...state,
    authDemo: {
      ...state.authDemo,
      status: 'signed_out',
      hasUnsyncedDrafts: false,
    },
    offlineDemo: {
      ...state.offlineDemo,
      simulatedOffline: false,
      pendingSyncCount: 0,
    },
  };
}

export function signInDemo(state: PrototypeStoreState, email: string): PrototypeStoreState {
  return {
    ...state,
    authDemo: {
      ...state.authDemo,
      status: 'signed_in',
      email: email.trim() || state.authDemo.email,
    },
  };
}

export function deleteAccountDemo(_state: PrototypeStoreState): PrototypeStoreState {
  const fresh = createInitialPrototypeStore();
  return {
    ...fresh,
    studyOptIn: false,
    studyStatus: 'withdrawn',
    authDemo: {
      status: 'account_deleted',
      email: '',
      deletedAt: new Date().toISOString(),
      hasUnsyncedDrafts: false,
    },
  };
}

export function updateProfileIdentity(
  state: PrototypeStoreState,
  personaId: ActivePersonaId,
  patch: Partial<ProfileIdentityState>,
): PrototypeStoreState {
  return {
    ...state,
    profileOverrides: {
      ...state.profileOverrides,
      [personaId]: {
        ...state.profileOverrides[personaId],
        ...patch,
      },
    },
  };
}

export function saveQuestionnaireSubmission(
  state: PrototypeStoreState,
  milestone: 't0' | 'j14' | 'j28' | 'j42' | 'voletE',
  payload: T0Submission | J14Submission | J28Submission | J42Submission | VoletESubmission,
): PrototypeStoreState {
  const nextQuestionnaires: QuestionnairesStoreState = {
    ...state.questionnaires,
    ...(milestone === 't0' ? { t0: payload as T0Submission } : {}),
    ...(milestone === 'j14' ? { j14: payload as J14Submission } : {}),
    ...(milestone === 'j28' ? { j28: payload as J28Submission } : {}),
    ...(milestone === 'j42' ? { j42: payload as J42Submission } : {}),
    ...(milestone === 'voletE' ? { voletE: payload as VoletESubmission } : {}),
  };
  delete nextQuestionnaires.deferredUntil;
  return {
    ...state,
    questionnaires: nextQuestionnaires,
  };
}

export function deferQuestionnaireBanner(state: PrototypeStoreState): PrototypeStoreState {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return {
    ...state,
    questionnaires: {
      ...state.questionnaires,
      deferredUntil: tomorrow,
    },
  };
}

export function editSession(
  state: PrototypeStoreState,
  sessionId: string,
  patch: Partial<SessionRecord>,
): PrototypeStoreState {
  return syncDerivedGoals({
    ...state,
    sessions: state.sessions.map((s) => (s.id === sessionId ? { ...s, ...patch } : s)),
  });
}

export function deleteSession(state: PrototypeStoreState, sessionId: string): PrototypeStoreState {
  return syncDerivedGoals({
    ...state,
    sessions: state.sessions.filter((s) => s.id !== sessionId),
  });
}

export function editGoal(
  state: PrototypeStoreState,
  goalId: string,
  patch: Partial<GoalRecord>,
): PrototypeStoreState {
  return {
    ...state,
    goals: state.goals.map((g) => (g.id === goalId ? { ...g, ...patch } : g)),
  };
}

export function setBodyMetricsConsent(
  state: PrototypeStoreState,
  personaId: ActivePersonaId,
  enabled: boolean,
): PrototypeStoreState {
  const current = state.bodyMetrics[personaId];
  return {
    ...state,
    questionnaires: {
      ...state.questionnaires,
      bodyMetricsConsentByPersona: {
        ...state.questionnaires.bodyMetricsConsentByPersona,
        [personaId]: enabled,
      },
    },
    bodyMetrics: {
      ...state.bodyMetrics,
      [personaId]: enabled
        ? { ...current, showPrivateMetrics: true }
        : { showPrivateMetrics: false, weightKg: [], waistCm: [] },
    },
  };
}

export function addBodyMetricEntry(
  state: PrototypeStoreState,
  personaId: ActivePersonaId,
  entry: { label: string; weightKg?: number; waistCm?: number },
): PrototypeStoreState {
  const current = state.bodyMetrics[personaId];
  const cleanLabel =
    entry.label.trim() ||
    new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
  return {
    ...state,
    questionnaires: {
      ...state.questionnaires,
      bodyMetricsConsentByPersona: {
        ...state.questionnaires.bodyMetricsConsentByPersona,
        [personaId]: true,
      },
    },
    bodyMetrics: {
      ...state.bodyMetrics,
      [personaId]: {
        showPrivateMetrics: true,
        weightKg:
          entry.weightKg !== undefined && entry.weightKg > 0
            ? [
                ...current.weightKg,
                { label: cleanLabel, value: Math.round(entry.weightKg * 10) / 10 },
              ]
            : current.weightKg,
        waistCm:
          entry.waistCm !== undefined && entry.waistCm > 0
            ? [
                ...current.waistCm,
                { label: cleanLabel, value: Math.round(entry.waistCm * 10) / 10 },
              ]
            : current.waistCm,
      },
    },
  };
}

export function deleteBodyMetricEntry(
  state: PrototypeStoreState,
  personaId: ActivePersonaId,
  kind: 'weight' | 'waist' | 'all',
  index?: number,
): PrototypeStoreState {
  const current = state.bodyMetrics[personaId];
  if (kind === 'all') {
    return {
      ...state,
      bodyMetrics: {
        ...state.bodyMetrics,
        [personaId]: { ...current, weightKg: [], waistCm: [] },
      },
    };
  }
  return {
    ...state,
    bodyMetrics: {
      ...state.bodyMetrics,
      [personaId]: {
        ...current,
        weightKg:
          kind === 'weight' && index !== undefined
            ? current.weightKg.filter((_, i) => i !== index)
            : current.weightKg,
        waistCm:
          kind === 'waist' && index !== undefined
            ? current.waistCm.filter((_, i) => i !== index)
            : current.waistCm,
      },
    },
  };
}

export function acceptFriendRequest(
  state: PrototypeStoreState,
  requestId: string,
): PrototypeStoreState {
  const req = state.friendRequests.find((r) => r.id === requestId);
  if (!req) return state;
  const nextClose =
    req.kind === 'close_friend' && !state.closeFriendIds.includes(req.memberId)
      ? [...state.closeFriendIds, req.memberId]
      : state.closeFriendIds;
  const alreadyKnown =
    CIRCLE_MEMBERS.some((m) => m.id === req.memberId) ||
    state.acceptedExternalFriends.some((m) => m.id === req.memberId);
  const nextExternal: CircleMemberSeed[] = alreadyKnown
    ? state.acceptedExternalFriends
    : [
        ...state.acceptedExternalFriends,
        {
          id: req.memberId,
          name: req.memberName,
          group: 'communaute',
          relation: req.kind === 'close_friend' ? 'close_friend' : 'friend',
          city: req.city || 'Lunéville',
          sessionsPerWeek: 2,
          highlightNote: req.note ?? 'Membre ajouté au Cercle',
        },
      ];
  return {
    ...state,
    friendRequests: state.friendRequests.filter((r) => r.id !== requestId),
    acceptedExternalFriends: nextExternal,
    removedFriendIds: state.removedFriendIds.filter((id) => id !== req.memberId),
    closeFriendIds: nextClose,
    pendingCloseFriendIds: state.pendingCloseFriendIds.filter((id) => id !== req.memberId),
    socialInteractionsCount: state.socialInteractionsCount + 1,
  };
}

export function declineFriendRequest(
  state: PrototypeStoreState,
  requestId: string,
): PrototypeStoreState {
  return {
    ...state,
    friendRequests: state.friendRequests.filter((r) => r.id !== requestId),
  };
}

export function sendFriendRequest(
  state: PrototypeStoreState,
  member: { memberId: string; memberName: string; city: string; kind?: 'friend' | 'close_friend' },
): PrototypeStoreState {
  if (state.friendRequests.some((r) => r.memberId === member.memberId)) return state;
  const nextReq: FriendRequestItem = {
    id: `req-${Date.now().toString(36)}`,
    memberId: member.memberId,
    memberName: member.memberName,
    city: member.city,
    mutualCount: 1,
    kind: member.kind ?? 'friend',
    direction: 'outgoing',
  };
  return {
    ...state,
    friendRequests: [nextReq, ...state.friendRequests],
    socialInteractionsCount: state.socialInteractionsCount + 1,
  };
}

export function toggleCloseFriendReciprocal(
  state: PrototypeStoreState,
  memberId: string,
  mode: 'propose' | 'confirm_remove' | 'cancel_pending' | 'simulate_accept',
): PrototypeStoreState {
  if (mode === 'propose') {
    if (state.closeFriendIds.includes(memberId) || state.pendingCloseFriendIds.includes(memberId)) {
      return state;
    }
    return {
      ...state,
      pendingCloseFriendIds: [...state.pendingCloseFriendIds, memberId],
    };
  }
  if (mode === 'simulate_accept') {
    return {
      ...state,
      pendingCloseFriendIds: state.pendingCloseFriendIds.filter((id) => id !== memberId),
      closeFriendIds: state.closeFriendIds.includes(memberId)
        ? state.closeFriendIds
        : [...state.closeFriendIds, memberId],
    };
  }
  if (mode === 'cancel_pending') {
    return {
      ...state,
      pendingCloseFriendIds: state.pendingCloseFriendIds.filter((id) => id !== memberId),
    };
  }
  // confirm_remove: symmetric deactivation (CDC §5.1)
  return {
    ...state,
    closeFriendIds: state.closeFriendIds.filter((id) => id !== memberId),
    pendingCloseFriendIds: state.pendingCloseFriendIds.filter((id) => id !== memberId),
  };
}

export function removeFriend(state: PrototypeStoreState, memberId: string): PrototypeStoreState {
  return {
    ...state,
    removedFriendIds: state.removedFriendIds.includes(memberId)
      ? state.removedFriendIds
      : [...state.removedFriendIds, memberId],
    closeFriendIds: state.closeFriendIds.filter((id) => id !== memberId),
    pendingCloseFriendIds: state.pendingCloseFriendIds.filter((id) => id !== memberId),
  };
}

export function blockMember(state: PrototypeStoreState, memberId: string): PrototypeStoreState {
  return {
    ...state,
    blockedMemberIds: state.blockedMemberIds.includes(memberId)
      ? state.blockedMemberIds
      : [...state.blockedMemberIds, memberId],
    closeFriendIds: state.closeFriendIds.filter((id) => id !== memberId),
    pendingCloseFriendIds: state.pendingCloseFriendIds.filter((id) => id !== memberId),
  };
}

export function unblockMember(state: PrototypeStoreState, memberId: string): PrototypeStoreState {
  return {
    ...state,
    blockedMemberIds: state.blockedMemberIds.filter((id) => id !== memberId),
    removedFriendIds: state.removedFriendIds.filter((id) => id !== memberId),
  };
}

export function restoreRemovedFriend(
  state: PrototypeStoreState,
  memberId: string,
): PrototypeStoreState {
  return {
    ...state,
    removedFriendIds: state.removedFriendIds.filter((id) => id !== memberId),
  };
}

export function updateRelationOverride(
  state: PrototypeStoreState,
  memberId: string,
  patch: Partial<Omit<RelationOverride, 'memberId'>>,
): PrototypeStoreState {
  const prev: RelationOverride = state.relationOverrides[memberId] ?? {
    memberId,
    shareSessions: 'inherit',
    shareGoals: 'inherit',
    sharePlanB: 'inherit',
    allowSos: true,
    allowEncouragements: true,
  };
  return {
    ...state,
    relationOverrides: {
      ...state.relationOverrides,
      [memberId]: {
        ...prev,
        ...patch,
        memberId,
      },
    },
  };
}

export function editFeedPost(
  state: PrototypeStoreState,
  postId: string,
  patch: {
    title?: string;
    summary?: string;
    visibility?: 'friends' | 'close_friends';
    photoDataUrl?: string | null;
  },
): PrototypeStoreState {
  return {
    ...state,
    feedPosts: state.feedPosts.map((p) => {
      if (p.id !== postId) return p;
      const next: FeedPost = {
        ...p,
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.summary !== undefined ? { summary: patch.summary } : {}),
        ...(patch.visibility !== undefined ? { visibility: patch.visibility } : {}),
        editedAt: new Date().toISOString(),
      };
      if (patch.photoDataUrl === null) {
        delete next.photoDataUrl;
      } else if (patch.photoDataUrl !== undefined) {
        next.photoDataUrl = patch.photoDataUrl;
      }
      return next;
    }),
  };
}

export function deleteFeedPost(state: PrototypeStoreState, postId: string): PrototypeStoreState {
  return {
    ...state,
    feedPosts: state.feedPosts.filter((p) => p.id !== postId),
  };
}

export function reportFeedPost(state: PrototypeStoreState, postId: string): PrototypeStoreState {
  return {
    ...state,
    reportedPostIds: state.reportedPostIds.includes(postId)
      ? state.reportedPostIds
      : [...state.reportedPostIds, postId],
    feedPosts: state.feedPosts.map((p) => (p.id === postId ? { ...p, reported: true } : p)),
  };
}

export function editFeedComment(
  state: PrototypeStoreState,
  postId: string,
  commentId: string,
  nextText: string,
): PrototypeStoreState {
  const clean = nextText.trim();
  if (!clean) return state;
  return {
    ...state,
    feedPosts: state.feedPosts.map((p) =>
      p.id === postId
        ? {
            ...p,
            comments: p.comments.map((c) =>
              c.id === commentId ? { ...c, text: clean, editedAt: new Date().toISOString() } : c,
            ),
          }
        : p,
    ),
  };
}

export function deleteFeedComment(
  state: PrototypeStoreState,
  postId: string,
  commentId: string,
): PrototypeStoreState {
  return {
    ...state,
    feedPosts: state.feedPosts.map((p) =>
      p.id === postId ? { ...p, comments: p.comments.filter((c) => c.id !== commentId) } : p,
    ),
  };
}

export function createCustomChallenge(
  state: PrototypeStoreState,
  challenge: Omit<CustomChallengeItem, 'id' | 'joined'>,
): PrototypeStoreState {
  const next: CustomChallengeItem = {
    ...challenge,
    id: `chg-${Date.now().toString(36)}`,
    joined: true,
  };
  return {
    ...state,
    customChallenges: [next, ...state.customChallenges],
    socialInteractionsCount: state.socialInteractionsCount + 1,
  };
}

export function toggleJoinChallenge(
  state: PrototypeStoreState,
  challengeId: string,
): PrototypeStoreState {
  return {
    ...state,
    customChallenges: state.customChallenges.map((c) =>
      c.id === challengeId ? { ...c, joined: !c.joined } : c,
    ),
  };
}

export function leaveCustomChallenge(
  state: PrototypeStoreState,
  challengeId: string,
): PrototypeStoreState {
  return {
    ...state,
    customChallenges: state.customChallenges.filter((c) => c.id !== challengeId),
  };
}

export function createLocalOuting(
  state: PrototypeStoreState,
  outing: Omit<LocalOuting, 'id' | 'participantsCount'>,
  personaId: ActivePersonaId = 'axel',
): PrototypeStoreState {
  const next: LocalOuting = {
    ...outing,
    id: `out-custom-${Date.now().toString(36)}`,
    participantsCount: 1,
  };
  const nextWithCustom: PrototypeStoreState = {
    ...state,
    customOutings: [next, ...state.customOutings],
  };
  return joinOutingInRoutine(nextWithCustom, personaId, {
    id: next.id,
    title: next.title,
    dayLabel: next.dayLabel,
    fixedTime: next.fixedTime,
    sportId: next.sportId,
    sportLabel: next.sportLabel,
    minutes: next.minutes,
    km: next.km,
    socialContext: 'group',
  });
}

export function leaveOutingInRoutine(
  state: PrototypeStoreState,
  outingId: string,
): PrototypeStoreState {
  if (!state.joinedOutingIds.includes(outingId)) return state;
  return {
    ...state,
    joinedOutingIds: state.joinedOutingIds.filter((id) => id !== outingId),
    routineSlots: state.routineSlots.filter((slot) => slot.id !== `rt-outing-${outingId}`),
    sessions: state.sessions.filter((s) => !s.id.startsWith(`sess-outing-${outingId}-`)),
  };
}

export function saveWeeklyReview(
  state: PrototypeStoreState,
  personaId: ActivePersonaId,
  entry: Omit<WeeklyReviewEntry, 'id' | 'updatedAt'>,
): PrototypeStoreState {
  const existing = state.weeklyReviews[personaId] ?? [];
  const nextItem: WeeklyReviewEntry = {
    ...entry,
    id: `wr-${Date.now().toString(36)}`,
    updatedAt: new Date().toISOString(),
  };
  return {
    ...state,
    weeklyReviews: {
      ...state.weeklyReviews,
      [personaId]: [nextItem, ...existing.filter((item) => item.weekLabel !== entry.weekLabel)],
    },
  };
}

export function voteOnTrend(
  state: PrototypeStoreState,
  trendId: string,
  vote: 'relevant' | 'not_relevant' | 'unsure',
): PrototypeStoreState {
  return {
    ...state,
    trendVotes: {
      ...state.trendVotes,
      [trendId]: vote,
    },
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
      sessions: parsed.sessions.map((s) =>
        s.feelingScale !== undefined
          ? { ...s, feelingScale: Math.max(-5, Math.min(5, s.feelingScale)) }
          : s,
      ),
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
      authDemo:
        parsed.authDemo && typeof parsed.authDemo === 'object'
          ? { ...defaults.authDemo, ...parsed.authDemo }
          : defaults.authDemo,
      offlineDemo:
        parsed.offlineDemo && typeof parsed.offlineDemo === 'object'
          ? { ...defaults.offlineDemo, ...parsed.offlineDemo }
          : defaults.offlineDemo,
      profileOverrides:
        parsed.profileOverrides && typeof parsed.profileOverrides === 'object'
          ? {
              axel: { ...defaults.profileOverrides.axel, ...(parsed.profileOverrides.axel ?? {}) },
              prisca: {
                ...defaults.profileOverrides.prisca,
                ...(parsed.profileOverrides.prisca ?? {}),
              },
              stephane: {
                ...defaults.profileOverrides.stephane,
                ...(parsed.profileOverrides.stephane ?? {}),
              },
              new_user: {
                ...defaults.profileOverrides.new_user,
                ...(parsed.profileOverrides.new_user ?? {}),
              },
            }
          : defaults.profileOverrides,
      weekModes:
        parsed.weekModes && typeof parsed.weekModes === 'object'
          ? {
              ...defaults.weekModes,
              ...parsed.weekModes,
            }
          : defaults.weekModes,
      bodyMetrics:
        parsed.bodyMetrics && typeof parsed.bodyMetrics === 'object'
          ? {
              ...defaults.bodyMetrics,
              ...parsed.bodyMetrics,
            }
          : defaults.bodyMetrics,
      emailPrefs:
        parsed.emailPrefs && typeof parsed.emailPrefs === 'object'
          ? { ...DEFAULT_EMAIL_PREFS, ...parsed.emailPrefs, authSecurity: true }
          : defaults.emailPrefs,
      privacyDefaults:
        parsed.privacyDefaults && typeof parsed.privacyDefaults === 'object'
          ? { ...DEFAULT_PRIVACY_DEFAULTS, ...parsed.privacyDefaults }
          : defaults.privacyDefaults,
      studyStatus:
        parsed.studyStatus ?? (parsed.studyOptIn === false ? 'not_enrolled' : defaults.studyStatus),
      studyByPersona:
        parsed.studyByPersona && typeof parsed.studyByPersona === 'object'
          ? {
              axel: parsed.studyByPersona.axel ?? defaults.studyByPersona.axel,
              prisca: parsed.studyByPersona.prisca ?? defaults.studyByPersona.prisca,
              stephane: parsed.studyByPersona.stephane ?? defaults.studyByPersona.stephane,
              new_user: parsed.studyByPersona.new_user ?? defaults.studyByPersona.new_user,
            }
          : defaults.studyByPersona,
      questionnaires:
        parsed.questionnaires && typeof parsed.questionnaires === 'object'
          ? {
              ...defaults.questionnaires,
              ...parsed.questionnaires,
              bodyMetricsConsentByPersona: {
                ...defaults.questionnaires.bodyMetricsConsentByPersona,
                ...(parsed.questionnaires.bodyMetricsConsentByPersona ?? {}),
              },
            }
          : defaults.questionnaires,
      weeklyReviews:
        parsed.weeklyReviews && typeof parsed.weeklyReviews === 'object'
          ? {
              axel: parsed.weeklyReviews.axel ?? defaults.weeklyReviews.axel,
              prisca: parsed.weeklyReviews.prisca ?? defaults.weeklyReviews.prisca,
              stephane: parsed.weeklyReviews.stephane ?? defaults.weeklyReviews.stephane,
              new_user: parsed.weeklyReviews.new_user ?? defaults.weeklyReviews.new_user,
            }
          : defaults.weeklyReviews,
      trendVotes: parsed.trendVotes ?? defaults.trendVotes,
      friendRequests: Array.isArray(parsed.friendRequests)
        ? parsed.friendRequests
        : defaults.friendRequests,
      acceptedExternalFriends: Array.isArray(parsed.acceptedExternalFriends)
        ? parsed.acceptedExternalFriends
        : defaults.acceptedExternalFriends,
      pendingCloseFriendIds: Array.isArray(parsed.pendingCloseFriendIds)
        ? parsed.pendingCloseFriendIds
        : defaults.pendingCloseFriendIds,
      removedFriendIds: Array.isArray(parsed.removedFriendIds)
        ? parsed.removedFriendIds
        : defaults.removedFriendIds,
      blockedMemberIds: Array.isArray(parsed.blockedMemberIds)
        ? parsed.blockedMemberIds
        : defaults.blockedMemberIds,
      relationOverrides: parsed.relationOverrides ?? defaults.relationOverrides,
      customChallenges: Array.isArray(parsed.customChallenges)
        ? parsed.customChallenges
        : defaults.customChallenges,
      customOutings: Array.isArray(parsed.customOutings)
        ? parsed.customOutings
        : defaults.customOutings,
      reportedPostIds: Array.isArray(parsed.reportedPostIds)
        ? parsed.reportedPostIds
        : defaults.reportedPostIds,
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
