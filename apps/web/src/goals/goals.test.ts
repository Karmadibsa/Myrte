import { describe, expect, it } from 'vitest';
import {
  draftFromGoal,
  emptyGoalDraft,
  goalProgress,
  parseGoalNumber,
  readGoalDraft,
  requireFriendGoals,
  requireGoals,
} from './goals';

const goal = {
  id: 'g1',
  category: 'sport_cap',
  title: 'Courir 10 km',
  unit: 'km',
  start_value: 6,
  current_value: 7,
  target_value: 10,
  deadline_mode: 'own_pace',
  flexible_period: null,
  due_on: null,
  status: 'active',
  visibility: 'private',
  created_at: '2026-12-18T10:00:00Z',
  entries: [{ value: 7, recorded_on: '2026-12-18' }],
};

describe('goals', () => {
  it('relit un objectif sans rien changer, et refuse une visibilité inconnue', () => {
    const [row] = requireGoals([{ ...goal, target_value: 7.5 }]);
    expect(readGoalDraft(draftFromGoal(row!)).input).toMatchObject({
      title: 'Courir 10 km',
      unit: 'km',
      targetValue: 7.5,
      deadlineMode: 'own_pace',
    });
    expect(() => requireGoals([{ ...goal, visibility: 'public' }])).toThrow();
  });

  it('ne lit chez un ami que des objectifs en cours ou atteints', () => {
    expect(requireFriendGoals([goal])).toHaveLength(1);
    expect(() => requireFriendGoals([{ ...goal, status: 'archived' }])).toThrow();
  });

  it('refuses a malformed read instead of showing an empty list', () => {
    expect(requireGoals([goal])).toHaveLength(1);
    expect(requireGoals([])).toEqual([]);
    for (const bad of [null, {}, [{ ...goal, category: 'weight' }], [{ ...goal, entries: null }]])
      expect(() => requireGoals(bad)).toThrow('goals_read_unconfirmed');
  });

  it('reads French decimals and refuses free text', () => {
    expect(parseGoalNumber('7,5')).toBe(7.5);
    expect(parseGoalNumber('1 000')).toBe(1000);
    expect(parseGoalNumber('')).toBeNull();
    expect(parseGoalNumber('dix')).toBeUndefined();
    expect(parseGoalNumber('-3')).toBeUndefined();
  });

  it('keeps wellbeing on a 1 to 10 scale without unit', () => {
    const draft = { ...emptyGoalDraft, category: 'wellbeing' as const, title: 'Monter les étages' };
    expect(readGoalDraft({ ...draft, current: '4', unit: 'km' }).input).toMatchObject({
      unit: null,
      currentValue: 4,
      targetValue: 10,
    });
    expect(readGoalDraft({ ...draft, current: '12' }).error).toContain('1 à 10');
  });

  it('asks for the date or period that was chosen', () => {
    const draft = { ...emptyGoalDraft, title: 'Course du 14 juin' };
    expect(readGoalDraft({ ...draft, deadlineMode: 'fixed_date' }).error).toContain('date');
    expect(readGoalDraft({ ...draft, deadlineMode: 'flexible_period' }).error).toContain('période');
    expect(readGoalDraft({ ...draft, dueOn: '2027-06-14' }).input?.dueOn).toBeNull();
  });

  it('never shows more than 100 % nor an invented progress', () => {
    expect(goalProgress({ current_value: 12, target_value: 10 })).toBe(100);
    expect(goalProgress({ current_value: null, target_value: 10 })).toBeNull();
    expect(goalProgress({ current_value: 3, target_value: null })).toBeNull();
  });
});
