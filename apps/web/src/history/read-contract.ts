/** The history RPC is a read-only RETURNS TABLE projection. Invalid rows are
 * errors, not proof that a recorded session is absent or completed. */
export type HistoryRow = {
  session_id: string;
  activity_label: string;
  origin: 'planned' | 'spontaneous';
  result_status: 'completed_as_planned' | 'completed_adapted'
    | 'completed_spontaneous' | 'cancelled';
  display_date: string;
  duration_minutes: number | null;
  distance_meters: number | null;
  feeling_score: number | null;
  was_moved: boolean;
  reason_labels: string[];
};

function isNullableFiniteNumber(value: unknown) {
  return value === null || (typeof value === 'number' && Number.isFinite(value));
}

export function requireHistoryRows(value: unknown): HistoryRow[] {
  if (!Array.isArray(value) || !value.every((row: unknown) => {
    if (typeof row !== 'object' || row === null || Array.isArray(row)) return false;
    const item = row as Record<string, unknown>;
    return typeof item.session_id === 'string' && item.session_id.length > 0
      && typeof item.activity_label === 'string'
      && (item.origin === 'planned' || item.origin === 'spontaneous')
      && ['completed_as_planned', 'completed_adapted',
        'completed_spontaneous', 'cancelled'].includes(String(item.result_status))
      && typeof item.display_date === 'string'
      && /^\d{4}-\d{2}-\d{2}$/.test(item.display_date)
      && isNullableFiniteNumber(item.duration_minutes)
      && isNullableFiniteNumber(item.distance_meters)
      && isNullableFiniteNumber(item.feeling_score)
      && typeof item.was_moved === 'boolean'
      && Array.isArray(item.reason_labels)
      && item.reason_labels.every((label: unknown) => typeof label === 'string');
  })) {
    throw new Error('history_projection_unconfirmed');
  }
  return value as HistoryRow[];
}
