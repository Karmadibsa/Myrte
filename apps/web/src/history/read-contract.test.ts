import { describe, expect, it } from 'vitest';
import { requireHistoryRows } from './read-contract';

const row = {
  session_id: 'synthetic-session',
  activity_label: 'Marche',
  origin: 'planned',
  result_status: 'completed_adapted',
  display_date: '2026-10-16',
  duration_minutes: 35,
  distance_meters: null,
  feeling_score: 4,
  was_moved: false,
  company: null,
  used_plan_b: false,
  reason_labels: ['Adaptation du jour'],
};

describe('private session history read model', () => {
  it('accepts a confirmed empty set and valid history rows', () => {
    expect(requireHistoryRows([])).toEqual([]);
    expect(requireHistoryRows([row])).toEqual([row]);
  });
  it('rejects a null RPC envelope and malformed entries rather than claiming no history', () => {
    for (const value of [null, undefined, {}, [null], [{}]]) {
      expect(() => requireHistoryRows(value)).toThrow('history_projection_unconfirmed');
    }
  });
  it('rejects missing private display fields or reason lists', () => {
    expect(() => requireHistoryRows([{ ...row, reason_labels: null }])).toThrow(
      'history_projection_unconfirmed',
    );
    expect(() => requireHistoryRows([{ ...row, result_status: null }])).toThrow(
      'history_projection_unconfirmed',
    );
    expect(() => requireHistoryRows([{ ...row, display_date: 'broken' }])).toThrow(
      'history_projection_unconfirmed',
    );
  });
  it('refuses duplicate sessions, impossible dates and invalid SQL metric ranges', () => {
    const invalidRows = [
      [row, row],
      [{ ...row, display_date: '2026-02-31' }],
      [{ ...row, display_date: '2026-13-01' }],
      [{ ...row, duration_minutes: -2 }],
      [{ ...row, duration_minutes: 0 }],
      [{ ...row, distance_meters: -100 }],
      [{ ...row, distance_meters: 1.5 }],
      [{ ...row, feeling_score: 6 }],
      [{ ...row, feeling_score: -6 }],
      [{ ...row, feeling_score: 0.5 }],
      [{ ...row, reason_labels: [''] }],
      [{ ...row, activity_label: '   ' }],
    ];
    for (const rows of invalidRows) {
      expect(() => requireHistoryRows(rows)).toThrow('history_projection_unconfirmed');
    }
  });

  it('accepts the negative/neutral/positive feeling scale from SQL', () => {
    expect(
      requireHistoryRows([
        { ...row, session_id: 'negative', feeling_score: -5 },
        { ...row, session_id: 'neutral', feeling_score: 0 },
        { ...row, session_id: 'positive', feeling_score: 5 },
      ]),
    ).toHaveLength(3);
  });

  it('accepts valid spontaneous, cancelled and distance-only rows', () => {
    expect(
      requireHistoryRows([
        {
          ...row,
          origin: 'spontaneous',
          result_status: 'completed_spontaneous',
          duration_minutes: null,
          distance_meters: 2000,
          feeling_score: null,
          reason_labels: [],
        },
        {
          ...row,
          session_id: 'other-synthetic-session',
          result_status: 'cancelled',
          duration_minutes: null,
          feeling_score: null,
        },
      ]),
    ).toHaveLength(2);
  });
});
