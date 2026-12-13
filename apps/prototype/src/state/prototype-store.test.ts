import { describe, expect, it } from 'vitest';
import {
  acceptFriendRequest,
  activatePlanB,
  adaptSession,
  addBodyMetricEntry,
  addFeedComment,
  addGoal,
  addRoutineSlot,
  addSundaySession,
  blockMember,
  computeWeeklyKpis,
  createCustomChallenge,
  createInitialPrototypeStore,
  createLocalOuting,
  deferQuestionnaireBanner,
  deleteAccountDemo,
  deleteBodyMetricEntry,
  deleteGoal,
  deleteSession,
  editGoal,
  editSession,
  getPersonaStudy,
  incrementAxelPullups,
  joinOutingInRoutine,
  leaveOutingInRoutine,
  loadPrototypeStore,
  markSessionRestOrCancel,
  publishStoryCardToFeed,
  reEnrollInStudy,
  removeFriend,
  restoreRemovedFriend,
  revertSessionToPlanned,
  savePrototypeStore,
  saveQuestionnaireSubmission,
  saveWeeklyReview,
  setBodyMetricsConsent,
  setPersonaStudyEnrollment,
  setWeekMode,
  signInDemo,
  signOutDemo,
  toggleCloseFriendReciprocal,
  toggleFeedReaction,
  triggerUserSos,
  unblockMember,
  updateProfileIdentity,
  updateSessionFeeling,
  validateSessionAsPlanned,
  voteOnTrend,
  withdrawFromStudy,
  STORE_STORAGE_KEY,
} from './prototype-store';
import { buildAdminCohortCsv } from '../components/AdminDashboard';
import { ADMIN_COHORT_SEED } from '../data/admin-cohort-seed';
import { buildSessionsCsvString } from '../utils/personal-export';
import type { StorageLike } from './prototype-state';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

describe('prototype-store', () => {
  it('validates a planned session in 1 click and updates regularity cleanly', () => {
    const base = createInitialPrototypeStore();
    const before = computeWeeklyKpis(
      base.sessions.filter((s) => s.personaId === 'axel'),
      'normal',
      4,
    );
    expect(before.completedCount).toBe(2);
    expect(before.initialContractCount).toBe(4);
    expect(before.regularityActivePct).toBe(50);

    const next = validateSessionAsPlanned(base, 'ax-s4-3', 4);
    const after = computeWeeklyKpis(
      next.sessions.filter((s) => s.personaId === 'axel'),
      'normal',
      4,
    );
    expect(after.completedCount).toBe(3);
    expect(after.regularityActivePct).toBe(75);

    const regAfterValidate = next.goals.find((g) => g.id === 'goal-axel-reg')!;
    const reverted = revertSessionToPlanned(next, 'ax-s4-3');
    const revertedSession = reverted.sessions.find((s) => s.id === 'ax-s4-3')!;
    const regAfterRevert = reverted.goals.find((g) => g.id === 'goal-axel-reg')!;

    expect(revertedSession.status).toBe('planned');
    expect(revertedSession.actualMinutes).toBe(0);
    expect(revertedSession.actualKm).toBe(0);
    expect(revertedSession.feelingScale).toBeUndefined();
    expect(revertedSession.usedPlanB).toBeUndefined();
    expect(regAfterRevert.currentValue).toBe(regAfterValidate.currentValue - 1);
  });

  it('activates Plan B in 1 click and records adapted + counterfactual metrics', () => {
    const base = createInitialPrototypeStore();
    const next = activatePlanB(base, 'st-s4-1', true, 'work_time');
    const stephaneSessions = next.sessions.filter(
      (s) => s.personaId === 'stephane' && s.weekIndex === 4,
    );
    const kpi = computeWeeklyKpis(stephaneSessions, 'normal');

    expect(kpi.planBCount).toBe(1);
    expect(kpi.adaptedCount).toBe(1);
    expect(kpi.counterfactualCount).toBe(1);
    expect(kpi.counterfactualSavedMinutes).toBeGreaterThan(0);
  });

  it('excludes rest_decision from active denominator while preserving initial contract denominator', () => {
    let store = createInitialPrototypeStore();
    store = validateSessionAsPlanned(store, 'ax-s4-3');
    store = markSessionRestOrCancel(store, 'ax-s4-4', 'rest_decision', 'fatigue');

    const kpi = computeWeeklyKpis(
      store.sessions.filter((s) => s.personaId === 'axel'),
      'normal',
      4,
    );
    expect(kpi.initialContractCount).toBe(4);
    expect(kpi.activeDenominator).toBe(3);
    expect(kpi.completedCount).toBe(3);
    expect(kpi.regularityActivePct).toBe(100);
    expect(kpi.regularityInitialPct).toBe(75);
  });

  it('keeps spontaneous bonus sessions out of regularityActivePct (max 100%) while adding total volume', () => {
    let store = createInitialPrototypeStore();
    store = validateSessionAsPlanned(store, 'ax-s4-3');
    store = validateSessionAsPlanned(store, 'ax-s4-4');
    store = addSundaySession(store, 'axel', 'spontaneous', {
      sportId: 'walking',
      sportLabel: 'Marche active / Rando',
      title: 'Marche du dimanche',
      minutes: 45,
      km: 4.5,
    });

    const kpi = computeWeeklyKpis(
      store.sessions.filter((s) => s.personaId === 'axel'),
      'normal',
      4,
    );
    expect(kpi.regularityActivePct).toBe(100);
    expect(kpi.bonusCount).toBe(1);
    expect(kpi.bonusMinutes).toBe(45);
    expect(kpi.totalMinutes).toBeGreaterThan(100);
  });

  it('handles Sunday replacement of a remaining contract session and counterfactual adapted wording distinction', () => {
    let store = createInitialPrototypeStore();
    store = adaptSession(store, 'ax-s4-3', {
      obstacle: 'weather',
      adaptationType: 'other_sport',
      counterfactualChecked: false,
      actualMinutes: 25,
      actualKm: 0,
      feelingScale: 2,
    });
    store = addSundaySession(store, 'axel', 'replace', {
      sportId: 'walking',
      sportLabel: 'Marche active / Rando',
      title: 'Marche canal 45 min',
      minutes: 45,
      km: 4.5,
      targetSessionIdToReplace: 'ax-s4-4',
      counterfactualChecked: true,
    });

    const kpi = computeWeeklyKpis(
      store.sessions.filter((s) => s.personaId === 'axel'),
      'normal',
      4,
    );
    expect(kpi.completedCount).toBe(4);
    expect(kpi.regularityActivePct).toBe(100);
    expect(kpi.adaptedMinutes).toBeGreaterThan(kpi.counterfactualSavedMinutes);
  });

  it('supports week pause mode, goal/routine CRUD, and safe storage fallback', () => {
    const storage = createMemoryStorage();
    storage.setItem(STORE_STORAGE_KEY, '{corrupt');
    let store = loadPrototypeStore(storage);

    store = setWeekMode(store, 'axel', 'pause');
    const pausedKpi = computeWeeklyKpis(
      store.sessions.filter((s) => s.personaId === 'axel'),
      store.weekModes.axel,
      4,
    );
    expect(pausedKpi.regularityActivePct).toBeNull();

    const prevGoalsCount = store.goals.length;
    store = addGoal(store, {
      personaId: 'axel',
      category: 'sport_cap',
      title: '25 pompes',
      currentValue: 15,
      targetValue: 25,
      unit: 'pompes',
      deadlineMode: 'free',
      deadlineLabel: 'À mon rythme',
      visibility: 'friends',
    });
    expect(store.goals).toHaveLength(prevGoalsCount + 1);
    const addedId = store.goals[store.goals.length - 1]!.id;
    store = deleteGoal(store, addedId);
    expect(store.goals).toHaveLength(prevGoalsCount);

    const prevSlots = store.routineSlots.length;
    store = addRoutineSlot(store, {
      personaId: 'axel',
      planningMode: 'floating_bank',
      dayLabel: 'Jeudi (souple)',
      timeCue: 'noon',
      sportId: 'swimming',
      sportLabel: 'Piscine / Natation',
      title: 'Natation souple 1500m',
      tag: 'Endurance',
      plannedMinutes: 40,
      plannedKm: 1.5,
      plannedElevationM: 0,
      socialContext: 'solo',
      planBDescription: '20 min mobilité',
    });
    expect(store.routineSlots).toHaveLength(prevSlots + 1);

    savePrototypeStore(store, storage);
    expect(loadPrototypeStore(storage).routineSlots).toHaveLength(prevSlots + 1);
  });

  it('syncs regularity goal progress across tabs, supports pullups + Week 4 routine mirroring, and backfills legacy snapshots', () => {
    const base = createInitialPrototypeStore();
    const regBefore = base.goals.find((g) => g.id === 'goal-axel-reg')!;
    const validated = validateSessionAsPlanned(base, 'ax-s4-3', 4);
    const regAfter = validated.goals.find((g) => g.id === 'goal-axel-reg')!;

    expect(regAfter.currentValue).toBe(regBefore.currentValue + 1);
    expect(regAfter.historyPoints.at(-1)?.value).toBe(regAfter.currentValue);

    const pullupsBefore = validated.goals.find((g) => g.id === 'goal-axel-pullups')!;
    const afterPullup = incrementAxelPullups(validated);
    const pullupsAfter = afterPullup.goals.find((g) => g.id === 'goal-axel-pullups')!;
    expect(pullupsAfter.currentValue).toBe(pullupsBefore.currentValue + 1);
    expect(pullupsAfter.historyPoints.at(-1)?.value).toBe(pullupsAfter.currentValue);

    const slotCount = afterPullup.routineSlots.length;
    const sessionCount = afterPullup.sessions.length;
    const withWeek4 = addRoutineSlot(
      afterPullup,
      {
        personaId: 'axel',
        planningMode: 'fixed_day',
        dayLabel: 'Vendredi',
        timeCue: 'morning',
        sportId: 'walking',
        sportLabel: 'Marche active / Rando',
        title: 'Marche réveil 30 min',
        tag: 'Marche active',
        plannedMinutes: 30,
        plannedKm: 3.2,
        plannedElevationM: 0,
        socialContext: 'solo',
        planBDescription: '15 min étirements',
      },
      true,
    );
    expect(withWeek4.routineSlots).toHaveLength(slotCount + 1);
    expect(withWeek4.sessions).toHaveLength(sessionCount + 1);

    const withoutWeek4 = addRoutineSlot(
      withWeek4,
      {
        personaId: 'axel',
        planningMode: 'floating_bank',
        dayLabel: 'Samedi (souple)',
        timeCue: 'flexible',
        sportId: 'other',
        sportLabel: 'Autre / Sport personnalisé',
        title: 'Mobilité douce',
        tag: 'Mobilité / Détente',
        plannedMinutes: 20,
        plannedKm: 0,
        plannedElevationM: 0,
        socialContext: 'solo',
        planBDescription: '10 min respiration',
      },
      false,
    );
    expect(withoutWeek4.routineSlots).toHaveLength(slotCount + 2);
    expect(withoutWeek4.sessions).toHaveLength(sessionCount + 1);

    const storage = createMemoryStorage();
    storage.setItem(
      STORE_STORAGE_KEY,
      JSON.stringify({
        sessions: base.sessions,
        goals: base.goals,
        routineSlots: base.routineSlots,
      }),
    );
    const hydrated = loadPrototypeStore(storage);
    expect(hydrated.feedPosts.length).toBeGreaterThan(0);
    expect(hydrated.bingoCells.length).toBeGreaterThan(0);
    expect(hydrated.challengeCounters.axelEffortKm).toBe(21);
    expect(hydrated.notificationPrefs).toEqual({
      webPushEnabled: false,
      sosCloseFriends: true,
      sundayWrapUp: true,
      gentleSlotReminder: false,
      quietHours: '21:30 - 07:30',
    });
  });

  it('publishes Story Cards to Circle feed and updates reactions and comments', () => {
    let store = createInitialPrototypeStore();
    const initialPosts = store.feedPosts.length;
    store = publishStoryCardToFeed(store, 'prisca', {
      title: 'Séance maintenue grâce au Plan B',
      summary: '25 min EF au sec malgré la pluie.',
      badge: 'Plan B',
    });
    expect(store.feedPosts).toHaveLength(initialPosts + 1);
    const createdPost = store.feedPosts[0]!;
    expect(createdPost.authorName).toBe('Prisca M.');

    store = toggleFeedReaction(store, createdPost.id, 'solid');
    expect(store.feedPosts[0]?.reactions.solid).toBe(1);
    expect(store.feedPosts[0]?.myReaction).toBe('solid');

    store = toggleFeedReaction(store, createdPost.id, 'solid');
    expect(store.feedPosts[0]?.reactions.solid).toBe(0);
    expect(store.feedPosts[0]?.myReaction).toBeUndefined();

    store = addFeedComment(store, createdPost.id, {
      authorId: 'axel',
      authorName: 'Axel M.',
      text: 'Bravo pour l’adaptation !',
      isPrivateForAuthor: false,
    });
    expect(store.feedPosts[0]?.comments).toHaveLength(1);
  });

  it('supports study withdrawal, account sign-out/deletion, and questionnaires persistence', () => {
    let store = createInitialPrototypeStore();
    store = saveQuestionnaireSubmission(store, 'j14', {
      submittedAt: '2026-12-04T18:00:00Z',
      voletA: { A1: 4 },
      b1Score: 8,
      c1Load: 2,
      c2aPlanB: '5',
      c2bGuides: '4',
      c3SocialEffect: { circle: '4' },
      c4Pressure: 1,
      c5OpenNote: 'Très utile',
    });
    expect(store.questionnaires.j14?.b1Score).toBe(8);

    store = deferQuestionnaireBanner(store);
    expect(store.questionnaires.deferredUntil).toBeTruthy();

    store = saveQuestionnaireSubmission(store, 'voletE', {
      submittedAt: '2026-12-04T18:05:00Z',
      selectedReasons: ['L’application ne me convenait pas (phrase optionnelle)'],
      reasonOtherText: 'Trop occupé en décembre',
    });
    expect(store.questionnaires.voletE?.reasonOtherText).toBe('Trop occupé en décembre');

    store = withdrawFromStudy(store, 'purge_before_publication', 'Pause perso');
    expect(store.studyOptIn).toBe(false);
    expect(store.studyStatus).toBe('withdrawn');
    expect(store.questionnaires.j14).toBeUndefined();

    store = reEnrollInStudy(store);
    expect(store.studyOptIn).toBe(true);
    expect(store.studyStatus).toBe('active');

    store = signOutDemo(store);
    expect(store.authDemo.status).toBe('signed_out');
    store = signInDemo(store, 'testeur@myrte.fr');
    expect(store.authDemo.status).toBe('signed_in');
    expect(store.authDemo.email).toBe('testeur@myrte.fr');

    store = deleteAccountDemo(store);
    expect(store.authDemo.status).toBe('account_deleted');
    expect(store.studyOptIn).toBe(false);
  });

  it('handles -5..+5 Feeling Scale, CRUD sessions/goals/body metrics, social reciprocity, outings, and CSV export', () => {
    let store = createInitialPrototypeStore();
    store = updateSessionFeeling(store, 'ax-s4-1', -4);
    expect(store.sessions.find((s) => s.id === 'ax-s4-1')?.feelingScale).toBe(-4);

    store = editSession(store, 'ax-s4-3', { title: 'Footing ajusté', plannedMinutes: 35 });
    expect(store.sessions.find((s) => s.id === 'ax-s4-3')?.title).toBe('Footing ajusté');
    const countBeforeDel = store.sessions.length;
    store = deleteSession(store, 'ax-s4-4');
    expect(store.sessions).toHaveLength(countBeforeDel - 1);

    store = editGoal(store, 'goal-axel-pullups', { targetValue: 5 });
    expect(store.goals.find((g) => g.id === 'goal-axel-pullups')?.targetValue).toBe(5);

    store = setBodyMetricsConsent(store, 'prisca', true);
    store = addBodyMetricEntry(store, 'prisca', { label: '04/12', weightKg: 61.2, waistCm: 71 });
    expect(store.bodyMetrics.prisca.weightKg).toHaveLength(1);
    store = deleteBodyMetricEntry(store, 'prisca', 'weight', 0);
    expect(store.bodyMetrics.prisca.weightKg).toHaveLength(0);

    const firstReq = store.friendRequests[0]!;
    store = acceptFriendRequest(store, firstReq.id);
    expect(store.closeFriendIds).toContain(firstReq.memberId);

    store = toggleCloseFriendReciprocal(store, 'marie', 'propose');
    expect(store.pendingCloseFriendIds).toContain('marie');
    store = toggleCloseFriendReciprocal(store, 'marie', 'simulate_accept');
    expect(store.closeFriendIds).toContain('marie');
    store = toggleCloseFriendReciprocal(store, 'marie', 'confirm_remove');
    expect(store.closeFriendIds).not.toContain('marie');

    store = blockMember(store, 'thomas');
    expect(store.blockedMemberIds).toContain('thomas');
    store = unblockMember(store, 'thomas');
    expect(store.blockedMemberIds).not.toContain('thomas');

    store = createLocalOuting(store, {
      title: 'Marche canal test',
      city: 'Nancy',
      dayLabel: 'Samedi',
      fixedTime: '10:00',
      sportId: 'walking',
      sportLabel: 'Marche active / Rando',
      minutes: 45,
      km: 5,
      organizer: 'Axel M.',
    });
    const customOutId = store.customOutings[0]!.id;
    store = joinOutingInRoutine(store, 'axel', {
      id: 'out-canal-marne',
      title: 'Marche Canal',
      dayLabel: 'Dimanche',
      fixedTime: '09:30',
      sportId: 'walking',
      sportLabel: 'Marche',
      minutes: 50,
      km: 5,
      socialContext: 'group',
    });
    expect(store.joinedOutingIds).toContain('out-canal-marne');
    store = leaveOutingInRoutine(store, 'out-canal-marne');
    expect(store.joinedOutingIds).not.toContain('out-canal-marne');
    expect(customOutId).toBeTruthy();

    store = createCustomChallenge(store, {
      title: 'Relais décembre',
      format: 'relay',
      duration: '4w',
      startMode: 'today',
      targetSummary: 'Relais de constance',
      participantIds: ['axel', 'prisca'],
      createdByPersona: 'axel',
    });
    expect(store.customChallenges).toHaveLength(1);

    store = saveWeeklyReview(store, 'axel', {
      weekLabel: 'Semaine S4',
      whatHelped: 'Plan B',
      whatComplicated: 'Pluie',
      wantsChange: 'no',
    });
    store = voteOnTrend(store, 'trend-social', 'relevant');
    expect(store.trendVotes['trend-social']).toBe('relevant');

    const csv = buildSessionsCsvString('axel', store);
    expect(csv).toContain('Semaine;Jour;Sport');
    expect(csv).toContain('Footing ajusté');
  });

  it('guarantees V3.3 regressions: new_user isolation, SOS senderId, signOut purge, regularity addGoal, outing participants, and per-persona study', () => {
    let store = createInitialPrototypeStore();

    // 1. new_user isolation from Axel
    const axelWeightBefore = store.bodyMetrics.axel.weightKg.length;
    store = updateProfileIdentity(store, 'new_user', { firstName: 'Nadia', city: 'Nancy' });
    store = setBodyMetricsConsent(store, 'new_user', false);
    store = setPersonaStudyEnrollment(store, 'new_user', true);
    expect(store.profileOverrides.axel.firstName).toBe('Axel');
    expect(store.bodyMetrics.axel.weightKg).toHaveLength(axelWeightBefore);
    expect(getPersonaStudy(store, 'new_user').optIn).toBe(true);

    // 2. SOS records senderId cleanly
    store = triggerUserSos(store, 'axel', 'Axel', 'Sortie Mercredi', 'Petite baisse d’élan');
    expect(store.sosAlerts[0]?.senderId).toBe('axel');

    // 3. signOutDemo purges offline drafts flags cleanly
    store = {
      ...store,
      offlineDemo: { ...store.offlineDemo, simulatedOffline: true, pendingSyncCount: 3 },
      authDemo: { ...store.authDemo, hasUnsyncedDrafts: true },
    };
    store = signOutDemo(store);
    expect(store.authDemo.status).toBe('signed_out');
    expect(store.authDemo.hasUnsyncedDrafts).toBe(false);
    expect(store.offlineDemo.simulatedOffline).toBe(false);
    expect(store.offlineDemo.pendingSyncCount).toBe(0);

    // 4. Adding a regularity goal syncs progress immediately
    store = addGoal(store, {
      personaId: 'axel',
      category: 'regularity',
      title: 'Objectif régularité secondaire',
      currentValue: 0,
      targetValue: 16,
      unit: 'séances',
      deadlineMode: 'free',
      deadlineLabel: 'À mon rythme',
      visibility: 'friends',
    });
    const addedReg = store.goals.find((g) => g.title === 'Objectif régularité secondaire');
    expect(addedReg?.currentValue).toBeGreaterThan(0);

    // 5. createLocalOuting starts at 1 participant and creates routine + S4 session
    const slotsBefore = store.routineSlots.length;
    const sessBefore = store.sessions.length;
    store = createLocalOuting(
      store,
      {
        title: 'Marche test P1',
        city: 'Lunéville',
        dayLabel: 'Dimanche',
        fixedTime: '09:00',
        sportId: 'walking',
        sportLabel: 'Marche active / Rando',
        minutes: 40,
        km: 4,
        organizer: 'Axel M.',
      },
      'axel',
    );
    expect(store.customOutings[0]?.participantsCount).toBe(1);
    expect(store.joinedOutingIds).toContain(store.customOutings[0]!.id);
    expect(store.routineSlots).toHaveLength(slotsBefore + 1);
    expect(store.sessions).toHaveLength(sessBefore + 1);

    // 6. Per-persona study withdrawal does not silently overwrite other personas
    store = withdrawFromStudy(store, 'keep_anonymized', 'Pause', 'prisca');
    expect(getPersonaStudy(store, 'prisca').status).toBe('withdrawn');
    expect(getPersonaStudy(store, 'stephane').status).toBe('active');

    // 7. External friend request acceptance & removed friend restoration
    const ninaReq = store.friendRequests.find((r) => r.memberId === 'nina');
    expect(ninaReq).toBeTruthy();
    store = acceptFriendRequest(store, ninaReq!.id);
    expect(store.acceptedExternalFriends.some((m) => m.id === 'nina')).toBe(true);

    store = removeFriend(store, 'florian');
    expect(store.removedFriendIds).toContain('florian');
    store = restoreRemovedFriend(store, 'florian');
    expect(store.removedFriendIds).not.toContain('florian');
  });

  it('exports a pseudonymized UTF-8 semicolon CSV for the H1 cohort without personal identifiers', () => {
    const csv = buildAdminCohortCsv(ADMIN_COHORT_SEED);
    expect(csv.startsWith('\uFEFF')).toBe(true);

    const lines = csv.replace(/^\uFEFF/, '').split('\r\n');
    expect(lines).toHaveLength(11);
    expect(lines[0]).toBe(
      'ID;Jalon;A_initial_pct;A_actif_pct;D_adapt_pct;M_adapt_min;Obstacles;Ajustements_traces;C1_charge;C2a_planB;D1_global;D2_positif;D3_ajuste;J14;J28;Volet_E;Classification_H1',
    );
    expect(lines[1]?.startsWith('P01;')).toBe(true);
    expect(lines[10]?.startsWith('P10;')).toBe(true);

    expect(csv).not.toContain('@');
    expect(csv).not.toContain('Axel');
    expect(csv).not.toContain('Prisca');
    expect(csv).not.toContain('Stéphane');
  });
});
