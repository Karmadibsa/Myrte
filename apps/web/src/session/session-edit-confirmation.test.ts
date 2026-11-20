import { describe, expect, it } from 'vitest';
import type { UpdatePlannedSessionInput } from '@myrte/domain';
import { confirmedSessionEdit } from './session-edit-confirmation';

const owner = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const sessionId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const activityId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

const input: UpdatePlannedSessionInput = {
  sessionId,
  expectedUpdatedAt: '2026-10-15T08:00:00+02:00',
  activityTypeId: activityId,
  planningPrecision: 'datetime',
  plannedDate: '2026-10-19',
  plannedTime: '08:30',
  plannedDurationMinutes: 45,
  plannedDistanceMeters: 3500,
  intentionNote: 'Une sortie souple',
  secondaryReasonIds: [],
};

const row = {
  id: sessionId,
  user_id: owner,
  updated_at: '2026-10-16T20:00:00Z',
  origin: 'planned',
  result_status: null,
  activity_type_id: activityId,
  planning_precision: 'datetime',
  planned_date: '2026-10-19',
  planned_time: '08:30:00',
  planned_week_start: null,
  planned_duration_minutes: 45,
  planned_distance_meters: 3500,
  intention_note: 'Une sortie souple',
};

describe('planned-session update RPC receipt', () => {
  it('recognizes only a matching complete update returned by SQL', () => {
    expect(confirmedSessionEdit(row, owner, input)).toBe(true);
    expect(confirmedSessionEdit([row], owner, input)).toBe(true);
  });

  it('rejects wrong owner, session, origin or completed activity', () => {
    for (const mismatch of [
      { ...row, user_id: 'another-user' },
      { ...row, id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' },
      { ...row, origin: 'spontaneous' },
      { ...row, result_status: 'completed_as_planned' },
    ])
      expect(confirmedSessionEdit(mismatch, owner, input)).toBe(false);
  });

  it('rejects a stale or partial response even with HTTP 200', () => {
    for (const data of [
      null,
      undefined,
      {},
      [],
      [row, row],
      { ...row, updated_at: null },
      { ...row, planned_distance_meters: 4000 },
      { ...row, planned_date: '2026-10-20' },
      { ...row, activity_type_id: 'different' },
    ]) {
      expect(confirmedSessionEdit(data, owner, input)).toBe(false);
    }
  });

  it('recognizes an unscheduled week without confusing it with a dated session', () => {
    const weekly: UpdatePlannedSessionInput = {
      sessionId,
      expectedUpdatedAt: input.expectedUpdatedAt,
      activityTypeId: activityId,
      planningPrecision: 'week',
      plannedWeekStart: '2026-10-19',
      secondaryReasonIds: [],
    };
    const saved = {
      ...row,
      planning_precision: 'week',
      planned_date: null,
      planned_time: null,
      planned_week_start: '2026-10-19',
      planned_duration_minutes: null,
      planned_distance_meters: null,
      intention_note: null,
    };
    expect(confirmedSessionEdit(saved, owner, weekly)).toBe(true);
    expect(confirmedSessionEdit({ ...saved, planned_date: '2026-10-19' }, owner, weekly)).toBe(
      false,
    );
  });
});
