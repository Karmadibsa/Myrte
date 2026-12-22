import { describe, expect, it } from 'vitest';
import type { HistoryRow } from '../history/read-contract';
import { buildCompanyComparison } from './company-compare';

const row = (over: Partial<HistoryRow>): HistoryRow => ({
  session_id: 'a',
  activity_label: 'Course',
  origin: 'planned',
  result_status: 'completed_as_planned',
  display_date: '2026-12-15',
  duration_minutes: null,
  distance_meters: null,
  feeling_score: null,
  was_moved: false,
  reason_labels: [],
  company: null,
  used_plan_b: false,
  ...over,
});

describe('buildCompanyComparison', () => {
  it('compte par mode, moyenne le ressenti et signale les séances non renseignées', () => {
    const result = buildCompanyComparison(
      [
        row({ session_id: '1', company: 'solo', feeling_score: 2 }),
        row({ session_id: '2', company: 'solo', feeling_score: 3 }),
        row({ session_id: '3', company: 'duo' }),
        row({ session_id: '4' }),
        row({ session_id: '5', company: 'group', result_status: 'cancelled' }),
        row({ session_id: '6', company: 'group', display_date: '2026-01-01' }),
      ],
      28,
      '2026-12-19',
    );
    expect(result.stats.map((s) => [s.key, s.count, s.feeling])).toEqual([
      ['solo', 2, 2.5],
      ['duo', 1, null],
      ['group', 0, null],
    ]);
    expect(result.labelled).toBe(3);
    expect(result.unlabelled).toBe(1);
  });

  it('ajoute les séances prévues et tenues, séparées des séances faites', () => {
    const { stats } = buildCompanyComparison([row({ company: 'duo' })], 28, '2026-12-19', [
      { company: 'duo', due: 4, done: 3 },
    ]);
    expect(stats.find((s) => s.key === 'duo')).toMatchObject({ count: 1, due: 4, kept: 3 });
    expect(stats.find((s) => s.key === 'solo')).toMatchObject({ count: 0, due: 0, kept: 0 });
  });
});
