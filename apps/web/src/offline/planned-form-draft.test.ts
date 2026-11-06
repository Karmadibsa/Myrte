import { describe, expect, it } from 'vitest';
import {
  plannedFormDraftId,
  plannedFormDraftSchema,
  plannedDraftToCreateInput,
  readPlannedFormDraft,
} from './planned-form-draft';

const sample = {
  clientRequestId: '11111111-1111-4111-8111-111111111111',
  activityTypeId: '22222222-2222-4222-8222-222222222222',
  weekStart: '2026-10-12',
  precision: 'week' as const,
  plannedDate: '',
  plannedTime: '',
  duration: '40',
  distance: '',
  intentionNote: 'À placer selon mon énergie',
};

describe('resumable planned session form', () => {
  it('uses an account-specific key, not a global browser draft', () => {
    expect(plannedFormDraftId('user-a')).toBe('planned-form:user-a');
    expect(plannedFormDraftId('user-a')).not.toBe(plannedFormDraftId('user-b'));
    expect(() => plannedFormDraftId('')).toThrow();
  });

  it('restores a flexible weekly intention without imposing date or time', () => {
    expect(readPlannedFormDraft(sample)).toEqual(sample);
  });

  it('retains exact request id, week and values for a day-and-time intention', () => {
    const timed = {
      ...sample,
      precision: 'datetime',
      plannedDate: '2026-10-14',
      plannedTime: '18:30',
      duration: '30',
      intentionNote: 'Soir si possible',
    };
    expect(readPlannedFormDraft(timed)).toEqual(timed);
  });

  it('retains a possibly sent request ID across reload, without sending the marker in an RPC', () => {
    const snapshot = { ...sample, potentiallySent: true };
    expect(readPlannedFormDraft(snapshot)).toEqual(snapshot);
    const input = plannedDraftToCreateInput(snapshot);
    expect(input.clientRequestId).toBe(sample.clientRequestId);
    expect(input.plannedWeekStart).toBe(sample.weekStart);
    expect(input).not.toHaveProperty('potentiallySent');
    expect(
      plannedDraftToCreateInput({ ...snapshot, precision: 'date', plannedDate: '2026-10-13' }),
    ).toMatchObject({ planningPrecision: 'date', plannedDate: '2026-10-13' });
    expect(
      plannedDraftToCreateInput({
        ...snapshot,
        precision: 'datetime',
        plannedDate: '2026-10-13',
        plannedTime: '18:30',
      }),
    ).toMatchObject({
      planningPrecision: 'datetime',
      plannedDate: '2026-10-13',
      plannedTime: '18:30',
    });
    expect(readPlannedFormDraft({ ...sample, potentiallySent: 'yes' })).toBeNull();
  });

  it('allows partially typed fields before submission', () => {
    expect(
      plannedFormDraftSchema.safeParse({
        ...sample,
        activityTypeId: '',
        duration: '',
        distance: '',
        plannedTime: '',
      }).success,
    ).toBe(true);
  });

  it('rejects oversized, unexpected and malformed local payloads', () => {
    for (const invalid of [
      null,
      undefined,
      {},
      { ...sample, clientRequestId: 'not-a-uuid' },
      { ...sample, activityTypeId: 'invalid' },
      { ...sample, precision: 'minute' },
      { ...sample, weekStart: '../secret' },
      { ...sample, plannedTime: '28:98' },
      { ...sample, duration: '2'.repeat(200) },
      { ...sample, intentionNote: 'private'.repeat(200) },
    ])
      expect(readPlannedFormDraft(invalid)).toBeNull();
  });
});
