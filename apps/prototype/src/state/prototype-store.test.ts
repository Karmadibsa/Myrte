import { describe, expect, it } from 'vitest';
import {
  activatePlanB,
  adaptSession,
  addFeedComment,
  addGoal,
  addRoutineSlot,
  addSundaySession,
  computeWeeklyKpis,
  createInitialPrototypeStore,
  deleteGoal,
  incrementAxelPullups,
  loadPrototypeStore,
  markSessionRestOrCancel,
  publishStoryCardToFeed,
  revertSessionToPlanned,
  savePrototypeStore,
  setWeekMode,
  toggleFeedReaction,
  validateSessionAsPlanned,
  STORE_STORAGE_KEY,
} from './prototype-store';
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
});
