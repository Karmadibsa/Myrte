import { describe, expect, it } from 'vitest';
import {
  isSessionEditOutcomeUnconfirmed,
  readSessionEditDraft,
  sessionEditDraftId,
  toUpdateSessionInput,
} from './session-edit-draft';

const sessionId = '11111111-1111-4111-8111-111111111111';
const activityId = '22222222-2222-4222-8222-222222222222';
const baseline = {
  sessionId,
  expectedUpdatedAt: '2026-10-15T11:00:00.000+00:00',
  activityTypeId: activityId,
  planningPrecision: 'week' as const,
  plannedDate: '',
  plannedTime: '',
  plannedWeekStart: '2026-10-12',
  duration: '45',
  distance: '12000',
  intentionNote: 'Changer selon la météo',
  primaryReasonId: 3,
  secondaryReasonIds: [4, 5],
  reasonFreeText: 'Déplacement',
};

describe('session edit drafts', () => {
  it('isolates drafts by authenticated account and session UUID', () => {
    expect(sessionEditDraftId('one', sessionId)).not.toBe(sessionEditDraftId('two', sessionId));
    expect(() => sessionEditDraftId('one', '../other')).toThrow();
  });

  it('preserves original server revision, planning and reasons across reloads', () => {
    expect(readSessionEditDraft(baseline)).toEqual(baseline);
  });

  it('envoie le Plan B et le repère ensemble, et seulement si l’un des deux a été touché', () => {
    const saved = { planned_moment: 'evening', plan_b_description: 'Marche' };
    const dated = { ...baseline, planningPrecision: 'date' as const, plannedDate: '2026-10-15' };
    expect(toUpdateSessionInput(dated, false, saved)).not.toHaveProperty('planBDescription');
    expect(toUpdateSessionInput({ ...dated, planB: '' }, false, saved)).toMatchObject({
      planBDescription: null,
      plannedMoment: 'evening',
    });
    expect(
      toUpdateSessionInput({ ...baseline, plannedMoment: 'midday' }, false, saved),
    ).toMatchObject({ planBDescription: 'Marche', plannedMoment: null });
  });

  it('uses only relevant fields for week/date/datetime and never sends reasons without a planning change', () => {
    const unchanged = toUpdateSessionInput(baseline, false);
    expect(unchanged.planningPrecision).toBe('week');
    expect(unchanged.plannedWeekStart).toBe('2026-10-12');
    expect(unchanged.plannedDate).toBeUndefined();
    expect(unchanged.plannedTime).toBeUndefined();
    expect(unchanged.secondaryReasonIds).toEqual([]);
    expect(unchanged.reasonFreeText).toBeUndefined();

    const changed = toUpdateSessionInput(
      {
        ...baseline,
        planningPrecision: 'datetime',
        plannedDate: '2026-10-15',
        plannedTime: '18:30',
      },
      true,
    );
    expect(changed.plannedTime).toBe('18:30');
    expect(changed.plannedWeekStart).toBeUndefined();
    expect(changed.expectedUpdatedAt).toBe(baseline.expectedUpdatedAt);
    expect(changed.secondaryReasonIds).toEqual([4, 5]);
  });

  it('persists uncertainty across a reload without changing the RPC payload', () => {
    const prepared = readSessionEditDraft({ ...baseline, uncertainOperation: 'update' });
    expect(prepared?.uncertainOperation).toBe('update');
    expect(isSessionEditOutcomeUnconfirmed(prepared)).toBe(true);
    expect(isSessionEditOutcomeUnconfirmed(readSessionEditDraft(baseline))).toBe(false);
    expect(
      readSessionEditDraft({ ...baseline, uncertainOperation: 'delete' })?.uncertainOperation,
    ).toBe('delete');
    expect(readSessionEditDraft({ ...baseline, uncertainOperation: 'unknown' })).toBeNull();
    expect(toUpdateSessionInput(prepared!, true)).toEqual(toUpdateSessionInput(baseline, true));
  });

  it('refuses malformed and oversized stored form data', () => {
    for (const bad of [
      null,
      {},
      { ...baseline, sessionId: 'unsafe' },
      { ...baseline, expectedUpdatedAt: 'yesterday' },
      { ...baseline, planningPrecision: 'hour' },
      { ...baseline, intentionNote: 'a'.repeat(501) },
      { ...baseline, secondaryReasonIds: [1, 2, 3] },
      { ...baseline, plannedTime: '28:95' },
      { ...baseline, distance: 'a private token' },
    ])
      expect(readSessionEditDraft(bad)).toBeNull();
  });
});
