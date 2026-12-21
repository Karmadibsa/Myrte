/** Nombre de séances visées avant « Voir plus » : à peu près un écran de téléphone. */
export const HISTORY_PAGE = 6;

export type HistoryWeek<T> = { start: string; rows: T[] };

/** Lundi de la semaine d'une date AAAA-MM-JJ. */
function mondayOf(iso: string): string {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() || 7) - 1));
  return date.toISOString().slice(0, 10);
}

/**
 * Regroupe par semaine et s'arrête après la semaine qui atteint la limite : une semaine
 * n'est jamais coupée en deux. `hidden` compte les séances restantes, à annoncer telles quelles.
 */
export function historyWeeks<T extends { display_date: string }>(
  rows: readonly T[],
  limit: number,
): { weeks: HistoryWeek<T>[]; hidden: number } {
  const byWeek = new Map<string, T[]>();
  for (const row of rows) {
    const start = mondayOf(row.display_date);
    byWeek.set(start, [...(byWeek.get(start) ?? []), row]);
  }
  const weeks: HistoryWeek<T>[] = [];
  let count = 0;
  for (const [start, weekRows] of byWeek) {
    if (count >= limit) break;
    weeks.push({ start, rows: weekRows });
    count += weekRows.length;
  }
  return { weeks, hidden: rows.length - count };
}
