import type { HistoryRow } from '../history/read-contract';

export type WeekBar = {
  /** Lundi de la semaine (AAAA-MM-JJ). */
  weekStart: string;
  /** « S1 » pour la plus ancienne des semaines affichées. */
  label: string;
  done: number;
  spontaneous: number;
  adapted: number;
  /** Adaptées grâce au Plan B préparé, comptées à part. */
  planB: number;
  rest: number;
  cancelled: number;
};

export function mondayOf(isoDay: string): string {
  const d = new Date(`${isoDay}T12:00:00Z`);
  const offset = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - offset);
  return d.toISOString().slice(0, 10);
}

export function addDays(isoDay: string, days: number): string {
  const d = new Date(`${isoDay}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Barres hebdomadaires sur `weeks` semaines se terminant à la semaine de `today`. */
export function buildWeeklyBars(rows: readonly HistoryRow[], today: string, weeks = 4): WeekBar[] {
  const last = mondayOf(today);
  const bars: WeekBar[] = [];
  for (let i = weeks - 1; i >= 0; i -= 1) {
    bars.push({
      weekStart: addDays(last, -7 * i),
      label: `S${weeks - i}`,
      done: 0,
      spontaneous: 0,
      adapted: 0,
      planB: 0,
      rest: 0,
      cancelled: 0,
    });
  }
  const byStart = new Map(bars.map((b) => [b.weekStart, b]));
  for (const row of rows) {
    const bar = byStart.get(mondayOf(row.display_date));
    if (!bar) continue;
    if (row.result_status === 'cancelled') bar.cancelled += 1;
    else if (row.result_status === 'rest_decision') bar.rest += 1;
    else if (row.result_status === 'completed_adapted')
      bar[row.used_plan_b ? 'planB' : 'adapted'] += 1;
    else if (row.result_status === 'completed_spontaneous') bar.spontaneous += 1;
    else bar.done += 1;
  }
  return bars;
}

/** Date du jour (AAAA-MM-JJ) dans le fuseau de la personne, comme `display_date` côté base. */
export function todayInZone(now: Date = new Date(), timeZone?: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}
