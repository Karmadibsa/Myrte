/**
 * Research H1 metrics are keyed by the Monday of a local calendar week.
 * Compute in UTC from the date-only input to avoid DST and timezone shifts.
 */
export function mondayForH1Date(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const day = new Date(`${value}T12:00:00.000Z`);
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== value) {
    return null;
  }
  const isoDay = day.getUTCDay() || 7;
  day.setUTCDate(day.getUTCDate() - isoDay + 1);
  return day.toISOString().slice(0, 10);
}

/** Lundi `weeks` semaines plus tard (ou plus tôt), calculé en UTC pour ignorer l'heure d'été. */
export function shiftH1Week(monday: string, weeks: number): string {
  const date = new Date(`${monday}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + weeks * 7);
  return date.toISOString().slice(0, 10);
}
