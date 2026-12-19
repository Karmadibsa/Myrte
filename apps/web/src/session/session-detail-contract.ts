/** Defensive envelope for the read-only get_my_session_detail RETURNS TABLE RPC. */
export type SessionDetail = {
  session_id: string;
  activity_label: string;
  planned_activity_label: string;
  actual_activity_label: string | null;
  origin: 'planned' | 'spontaneous';
  result_status:
    'completed_as_planned' | 'completed_adapted' | 'completed_spontaneous' | 'cancelled';
  display_date: string;
  planned_date: string | null;
  planned_time: string | null;
  planned_week_start: string | null;
  planned_duration_minutes: number | null;
  planned_distance_meters: number | null;
  actual_duration_minutes: number | null;
  actual_distance_meters: number | null;
  feeling_score: number | null;
  was_moved: boolean;
  intention_note: string | null;
  primary_reason_label: string | null;
  reason_free_text: string | null;
  secondary_reason_labels: string[];
  adaptation_labels: string[];
  adaptation_other_text: string | null;
  result_recorded_at: string | null;
  company: 'solo' | 'duo' | 'group' | null;
};

const statuses = [
  'completed_as_planned',
  'completed_adapted',
  'completed_spontaneous',
  'cancelled',
] as const;

const nullableText = (x: unknown): x is string | null => x === null || typeof x === 'string';
const nullableNumber = (x: unknown): x is number | null =>
  x === null || (typeof x === 'number' && Number.isFinite(x));
const textArray = (x: unknown): x is string[] =>
  Array.isArray(x) && x.every((item: unknown) => typeof item === 'string');

/**
 * Wrong-session or malformed responses must never masquerade as the detail
 * of a different completed activity, nor crash the list of adaptation labels.
 */
export function requireCompletedSessionDetail(
  data: unknown,
  expectedSessionId: string,
  expectedStatus: string,
): SessionDetail {
  if (
    !expectedSessionId ||
    !statuses.some((status) => status === expectedStatus) ||
    !Array.isArray(data) ||
    data.length !== 1
  ) {
    throw new Error('session_detail_unconfirmed');
  }
  const row = data[0] as unknown;
  if (!row || typeof row !== 'object' || Array.isArray(row)) {
    throw new Error('session_detail_unconfirmed');
  }
  const x = row as Record<string, unknown>;
  if (
    x.session_id !== expectedSessionId ||
    x.result_status !== expectedStatus ||
    typeof x.activity_label !== 'string' ||
    !x.activity_label ||
    typeof x.planned_activity_label !== 'string' ||
    !x.planned_activity_label ||
    !nullableText(x.actual_activity_label) ||
    (x.origin !== 'planned' && x.origin !== 'spontaneous') ||
    typeof x.display_date !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(x.display_date) ||
    !nullableText(x.planned_date) ||
    !nullableText(x.planned_time) ||
    !nullableText(x.planned_week_start) ||
    !nullableNumber(x.planned_duration_minutes) ||
    !nullableNumber(x.planned_distance_meters) ||
    !nullableNumber(x.actual_duration_minutes) ||
    !nullableNumber(x.actual_distance_meters) ||
    !nullableNumber(x.feeling_score) ||
    typeof x.was_moved !== 'boolean' ||
    !nullableText(x.intention_note) ||
    !nullableText(x.primary_reason_label) ||
    !nullableText(x.reason_free_text) ||
    !textArray(x.secondary_reason_labels) ||
    !textArray(x.adaptation_labels) ||
    !nullableText(x.adaptation_other_text) ||
    !nullableText(x.result_recorded_at) ||
    (x.company !== null && !['solo', 'duo', 'group'].includes(String(x.company)))
  ) {
    throw new Error('session_detail_unconfirmed');
  }
  return x as SessionDetail;
}
