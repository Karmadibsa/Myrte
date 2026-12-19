import { describe, expect, it } from 'vitest';
import { requireCompletedSessionDetail } from './session-detail-contract';

const id = '11111111-1111-4111-8111-111111111111';
const row = {
  session_id: id,
  activity_label: 'Marche',
  planned_activity_label: 'Marche',
  actual_activity_label: null,
  origin: 'planned',
  result_status: 'completed_adapted',
  display_date: '2026-10-16',
  planned_date: '2026-10-16',
  planned_time: '12:00:00',
  planned_week_start: null,
  planned_duration_minutes: 30,
  planned_distance_meters: null,
  actual_duration_minutes: 25,
  actual_distance_meters: 2500,
  feeling_score: 3,
  was_moved: false,
  company: null,
  intention_note: null,
  primary_reason_label: 'Emploi du temps',
  reason_free_text: null,
  secondary_reason_labels: ['Fatigue'],
  adaptation_labels: ['Durée'],
  adaptation_other_text: null,
  result_recorded_at: '2026-10-16T12:45:00Z',
};

describe('completed session RPC read model', () => {
  it('accepts exactly one matching, complete server row', () => {
    expect(requireCompletedSessionDetail([row], id, 'completed_adapted')).toEqual(row);
  });

  it('rejects an unrelated session or different server result status', () => {
    expect(() =>
      requireCompletedSessionDetail(
        [{ ...row, session_id: '22222222-2222-4222-8222-222222222222' }],
        id,
        'completed_adapted',
      ),
    ).toThrow('session_detail_unconfirmed');
    expect(() => requireCompletedSessionDetail([row], id, 'completed_as_planned')).toThrow(
      'session_detail_unconfirmed',
    );
  });

  it('does not interpret missing, double or malformed RPC rows as success', () => {
    for (const data of [null, undefined, [], [row, row], {}, [{ ...row, session_id: null }]]) {
      expect(() => requireCompletedSessionDetail(data, id, 'completed_adapted')).toThrow(
        'session_detail_unconfirmed',
      );
    }
  });

  it('rejects invalid adaptation and reasons fields before render', () => {
    for (const invalid of [
      { ...row, secondary_reason_labels: null },
      { ...row, adaptation_labels: null },
      { ...row, planned_activity_label: undefined },
      { ...row, display_date: null },
      { ...row, feeling_score: 'great' },
    ]) {
      expect(() => requireCompletedSessionDetail([invalid], id, 'completed_adapted')).toThrow(
        'session_detail_unconfirmed',
      );
    }
  });

  it('permits a confirmed spontaneous or cancelled session with nullable measurements', () => {
    expect(
      requireCompletedSessionDetail(
        [
          {
            ...row,
            origin: 'spontaneous',
            result_status: 'completed_spontaneous',
            planned_date: null,
            planned_time: null,
            actual_distance_meters: null,
            adaptation_labels: [],
            secondary_reason_labels: [],
          },
        ],
        id,
        'completed_spontaneous',
      ).origin,
    ).toBe('spontaneous');
    expect(
      requireCompletedSessionDetail(
        [
          {
            ...row,
            result_status: 'cancelled',
            actual_duration_minutes: null,
            actual_distance_meters: null,
            feeling_score: null,
            adaptation_labels: [],
            secondary_reason_labels: [],
          },
        ],
        id,
        'cancelled',
      ).result_status,
    ).toBe('cancelled');
  });
});
