/** Dates de la démo, toujours comptées à l'heure de Paris comme le fait la base. */
const PARIS_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export const parisDay = (date: Date): string => PARIS_DAY.format(date);
export const today = (): string => parisDay(new Date());
export const nowIso = (): string => new Date().toISOString();

const noon = (day: string) => new Date(`${day}T12:00:00Z`);

export function addDays(day: string, count: number): string {
  const date = noon(day);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}
/** 1 = lundi … 7 = dimanche. */
export const isoWeekday = (day: string): number => noon(day).getUTCDay() || 7;
export const monday = (day: string): string => addDays(day, 1 - isoWeekday(day));

/** Instant correspondant à une heure de Paris, été comme hiver. */
export function parisInstant(day: string, time: string): string {
  const guess = new Date(`${day}T${time.slice(0, 5)}:00Z`);
  const shown = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Paris',
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(guess);
  const offset = (Number(shown) - guess.getUTCHours() + 24) % 24;
  return new Date(guess.getTime() - offset * 3_600_000).toISOString();
}
