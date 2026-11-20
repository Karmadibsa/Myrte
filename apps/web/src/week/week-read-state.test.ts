import { describe, expect, it } from 'vitest';
import { requireWeekSessions, visibleWeekRead, type WeekReadState } from './week-read-state';

const authA = { syntheticSession: 'session-A' };
const authB = { syntheticSession: 'session-B' };
const row = {
  id: 'synthetic-session',
  activity_type_id: 'synthetic-walk',
  origin: 'planned',
  planning_precision: 'date',
  planned_date: '2026-10-12',
  planned_time: null,
  planned_week_start: null,
  actual_started_at: null,
  result_status: null,
  current_planning_state: 'scheduled',
  created_at: '2026-10-01T10:00:00Z',
} as const;

const ready: WeekReadState = {
  ownerId: 'user-A',
  authSession: authA,
  weekStart: '2026-10-12',
  phase: 'ready',
  rows: [{ ...row }],
  timezone: 'Europe/Paris',
  error: null,
};

describe('weekly activity list is scoped to exact account, session and week', () => {
  it('displays only the original verified week', () => {
    expect(visibleWeekRead(ready, 'user-A', authA, '2026-10-12')).toEqual(ready);
  });

  it('hides old rows immediately on week navigation, before useEffect', () => {
    expect(visibleWeekRead(ready, 'user-A', authA, '2026-10-19')).toEqual({
      ownerId: 'user-A',
      authSession: authA,
      weekStart: '2026-10-19',
      phase: 'loading',
      rows: [],
      timezone: null,
      error: null,
    });
  });

  it('hides old rows on account switch, token refresh and logout', () => {
    expect(visibleWeekRead(ready, 'user-B', authB, '2026-10-12').rows).toEqual([]);
    expect(visibleWeekRead(ready, 'user-A', authB, '2026-10-12').rows).toEqual([]);
    expect(visibleWeekRead(ready, null, null, '2026-10-12').rows).toEqual([]);
  });

  it('never shows an old list if a reload is pending or failed', () => {
    expect(
      visibleWeekRead({ ...ready, phase: 'loading' }, 'user-A', authA, '2026-10-12'),
    ).toMatchObject({ rows: [], timezone: null, phase: 'loading' });
    expect(
      visibleWeekRead(
        { ...ready, phase: 'error', error: 'network' },
        'user-A',
        authA,
        '2026-10-12',
      ),
    ).toMatchObject({ rows: [], timezone: null, phase: 'error', error: 'network' });
  });
});

describe('week sessions server response', () => {
  it('accepts a confirmed empty week and valid session rows', () => {
    expect(requireWeekSessions([])).toEqual([]);
    expect(requireWeekSessions([row])).toHaveLength(1);
  });

  it('does not mistake invalid/null responses for an empty calendar', () => {
    for (const data of [null, undefined, {}, '', [null], [{}]]) {
      expect(() => requireWeekSessions(data)).toThrow('week_sessions_unconfirmed');
    }
  });

  it('rejects spontaneous rows without a usable instant instead of dropping them silently', () => {
    const spontaneous = {
      ...row,
      origin: 'spontaneous',
      planning_precision: null,
      planned_date: null,
      actual_started_at: '2026-10-12T00:30:00+02:00',
    };
    expect(requireWeekSessions([spontaneous])).toHaveLength(1);
    expect(() => requireWeekSessions([{ ...spontaneous, actual_started_at: null }])).toThrow(
      'week_sessions_unconfirmed',
    );
    expect(() =>
      requireWeekSessions([{ ...spontaneous, actual_started_at: 'not-a-date' }]),
    ).toThrow('week_sessions_unconfirmed');
  });

  it('rejects duplicate session rows or malformed required fields', () => {
    expect(() => requireWeekSessions([row, row])).toThrow('week_sessions_unconfirmed');
    expect(() => requireWeekSessions([{ ...row, id: null }])).toThrow('week_sessions_unconfirmed');
    expect(() => requireWeekSessions([{ ...row, origin: 'unknown' }])).toThrow(
      'week_sessions_unconfirmed',
    );
    expect(() => requireWeekSessions([{ ...row, result_status: 'unrecognized_status' }])).toThrow(
      'week_sessions_unconfirmed',
    );
    expect(() => requireWeekSessions([{ ...row, planned_week_start: 12 }])).toThrow(
      'week_sessions_unconfirmed',
    );
  });
});
