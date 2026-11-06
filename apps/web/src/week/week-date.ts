/**
 * get_week_sessions filters spontaneous sessions using profiles.timezone.
 * The browser must group those sessions in that SAME zone, not by the UTC
 * prefix of a TIMESTAMPTZ returned by PostgREST.
 */
export function spontaneousSessionDate(timestamp: string, timezone: string): string | null {
  if (!timestamp || !timezone) return null;
  const instant = new Date(timestamp);
  if (!Number.isFinite(instant.getTime())) return null;
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(instant);
    const part = (key: string) => parts.find((entry) => entry.type === key)?.value;
    const year = part('year');
    const month = part('month');
    const day = part('day');
    return year && month && day ? `${year}-${month}-${day}` : null;
  } catch {
    return null;
  }
}
