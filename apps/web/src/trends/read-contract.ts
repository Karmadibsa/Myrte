/** Owner-checked projections for the private Tendances screen.
 * Null RPC envelopes are not proof that no trend or evidence exists. */
export type OwnedTrend = {
  id: string;
  user_id: string;
  title: string;
  statement: string;
  numerator: number | null;
  denominator: number | null;
  status: 'new' | 'viewed' | 'relevant' | 'not_relevant' | 'unsure' | 'adjusted' | 'archived';
};
export type TrendEvidenceDetail = {
  evidence_id: string;
  evidence_type: string;
  session_id: string | null;
  activity_label: string | null;
  session_date: string | null;
  planning_event_type: string | null;
  reason_label: string | null;
};
const statuses = new Set([
  'new',
  'viewed',
  'relevant',
  'not_relevant',
  'unsure',
  'adjusted',
  'archived',
]);
const record = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const nullableText = (value: unknown): boolean => value === null || typeof value === 'string';
const count = (value: unknown): boolean =>
  value === null || (typeof value === 'number' && Number.isInteger(value) && value >= 0);
function validDay(value: unknown): boolean {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** The database client reads at most 25 rows and returns each row's user_id. */
export function requireOwnTrends(data: unknown, ownerId: string): OwnedTrend[] {
  if (!ownerId || !Array.isArray(data) || data.length > 25) {
    throw new Error('trends_read_unconfirmed');
  }
  const seen = new Set<string>();
  for (const item of data) {
    if (
      !record(item) ||
      item.user_id !== ownerId ||
      typeof item.id !== 'string' ||
      !item.id ||
      seen.has(item.id) ||
      typeof item.title !== 'string' ||
      !item.title.trim() ||
      typeof item.statement !== 'string' ||
      !item.statement.trim() ||
      !statuses.has(String(item.status)) ||
      !count(item.numerator) ||
      !count(item.denominator)
    ) {
      throw new Error('trends_read_unconfirmed');
    }
    seen.add(item.id);
  }
  return data as OwnedTrend[];
}

/** get_trend_evidence_details RPC omits private owner IDs by design. Ownership
 * is enforced on the server; the caller separately verifies its JWT and
 * the currently selected known-owned trend before accepting the response. */
export function requireTrendEvidenceDetails(data: unknown): TrendEvidenceDetail[] {
  if (!Array.isArray(data) || data.length > 500) {
    throw new Error('trend_evidence_read_unconfirmed');
  }
  const seen = new Set<string>();
  for (const item of data) {
    if (
      !record(item) ||
      typeof item.evidence_id !== 'string' ||
      !item.evidence_id ||
      seen.has(item.evidence_id) ||
      typeof item.evidence_type !== 'string' ||
      !item.evidence_type ||
      !nullableText(item.session_id) ||
      !nullableText(item.activity_label) ||
      !(item.session_date === null || validDay(item.session_date)) ||
      !nullableText(item.planning_event_type) ||
      !nullableText(item.reason_label)
    ) {
      throw new Error('trend_evidence_read_unconfirmed');
    }
    seen.add(item.evidence_id);
  }
  return data as TrendEvidenceDetail[];
}
