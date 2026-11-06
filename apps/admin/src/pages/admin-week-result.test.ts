import { describe, expect, it } from 'vitest';
import { currentAdminWeekResult, type AdminWeekResult } from './admin-week-result';

const ready: AdminWeekResult<{ participant_code: string }> = {
  weekStart: '2026-10-12',
  phase: 'ready',
  rows: [{ participant_code: 'SYNTH-01' }],
  error: null,
};

describe('weekly H1 metrics scope', () => {
  it('presents the same verified week unchanged', () => {
    expect(currentAdminWeekResult('2026-10-12', ready)).toEqual(ready);
  });
  it("does not show last week's participant data after changing a date input", () => {
    expect(currentAdminWeekResult('2026-10-19', ready)).toEqual({
      weekStart: '2026-10-19',
      phase: 'loading',
      rows: [],
      error: null,
    });
  });
  it('does not show stale rows during loading or after failure', () => {
    expect(currentAdminWeekResult('2026-10-12', { ...ready, phase: 'loading' }).rows).toEqual([]);
    expect(
      currentAdminWeekResult('2026-10-12', {
        ...ready,
        phase: 'error',
        error: 'Lecture indisponible.',
      }),
    ).toMatchObject({ phase: 'error', rows: [], error: 'Lecture indisponible.' });
  });
  it('fails closed on missing dates rather than claiming unrelated data is current', () => {
    expect(currentAdminWeekResult('', ready).rows).toEqual([]);
  });
});
