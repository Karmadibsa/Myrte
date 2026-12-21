import { describe, expect, it } from 'vitest';
import { historyWeeks } from './weeks';

const rows = ['2026-12-20', '2026-12-14', '2026-12-13', '2026-12-07', '2026-11-30'].map(
  (display_date) => ({ display_date }),
);

describe('historique par semaine', () => {
  it('range du lundi au dimanche', () => {
    const { weeks, hidden } = historyWeeks(rows, 10);
    expect(weeks.map((week) => [week.start, week.rows.length])).toEqual([
      ['2026-12-14', 2],
      ['2026-12-07', 2],
      ['2026-11-30', 1],
    ]);
    expect(hidden).toBe(0);
  });

  it('ne coupe jamais une semaine et annonce le reste exact', () => {
    const { weeks, hidden } = historyWeeks(rows, 3);
    expect(weeks).toHaveLength(2);
    expect(hidden).toBe(1);
  });
});
