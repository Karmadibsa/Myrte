import { describe, expect, it } from 'vitest';
import type { HistoryRow } from '../history/read-contract';
import { buildWeeklyBars, todayInZone } from './weekly-bars';

const row = (day: string, status: HistoryRow['result_status']): HistoryRow => ({
  session_id: day + status,
  activity_label: 'Course',
  origin: 'planned',
  result_status: status,
  display_date: day,
  duration_minutes: null,
  distance_meters: null,
  feeling_score: null,
  was_moved: false,
  company: null,
  used_plan_b: false,
  reason_labels: [],
});

describe('buildWeeklyBars', () => {
  it('range les séances par semaine du lundi, S1 la plus ancienne', () => {
    const bars = buildWeeklyBars(
      [
        row('2026-12-14', 'completed_as_planned'), // lundi S4
        row('2026-12-20', 'completed_adapted'), // dimanche S4
        row('2026-12-08', 'cancelled'), // S3
        row('2026-12-10', 'completed_spontaneous'), // S3
        row('2026-10-01', 'completed_as_planned'), // hors fenêtre
      ],
      '2026-12-19',
    );
    expect(bars.map((b) => b.label)).toEqual(['S1', 'S2', 'S3', 'S4']);
    expect(bars[3]).toMatchObject({ weekStart: '2026-12-14', done: 1, adapted: 1, cancelled: 0 });
    expect(bars[2]).toMatchObject({
      weekStart: '2026-12-07',
      done: 0,
      spontaneous: 1,
      cancelled: 1,
    });
    expect(
      buildWeeklyBars(
        [{ ...row('2026-12-15', 'completed_adapted'), used_plan_b: true }],
        '2026-12-19',
      )[3],
    ).toMatchObject({ adapted: 0, planB: 1 });
    expect(bars[0]).toMatchObject({ done: 0, adapted: 0, cancelled: 0 });
  });
});

describe('todayInZone', () => {
  it('suit le fuseau demandé, pas UTC', () => {
    const lateSundayUtc = new Date('2026-12-20T23:30:00Z');
    expect(todayInZone(lateSundayUtc, 'Europe/Paris')).toBe('2026-12-21');
    expect(todayInZone(lateSundayUtc, 'UTC')).toBe('2026-12-20');
  });
});
