/** The history RPC is a read-only RETURNS TABLE projection. Invalid rows are
 * errors, not proof that a recorded session is absent or completed. */
export type HistoryRow = {
  session_id: string;
  activity_label: string;
  origin: 'planned' | 'spontaneous';
  result_status:
    'completed_as_planned' | 'completed_adapted' | 'completed_spontaneous' | 'cancelled';
  display_date: string;
  duration_minutes: number | null;
  distance_meters: number | null;
  feeling_score: number | null;
  was_moved: boolean;
  reason_labels: string[];
  company: 'solo' | 'duo' | 'group' | null;
  used_plan_b: boolean;
};

function actualIsoDay(value: unknown): boolean {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const day = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === value;
}

function nullablePositiveInteger(value: unknown): boolean {
  return value === null || (typeof value === 'number' && Number.isInteger(value) && value > 0);
}

function nullableFeeling(value: unknown): boolean {
  // SQL session_feelings enforces -5 <= feeling_score <= 5.
  return (
    value === null ||
    (typeof value === 'number' && Number.isInteger(value) && value >= -5 && value <= 5)
  );
}

export function requireHistoryRows(value: unknown): HistoryRow[] {
  if (!Array.isArray(value) || value.length > 100) {
    throw new Error('history_projection_unconfirmed');
  }
  const seen = new Set<string>();
  for (const row of value) {
    if (typeof row !== 'object' || row === null || Array.isArray(row)) {
      throw new Error('history_projection_unconfirmed');
    }
    const item = row as Record<string, unknown>;
    if (
      typeof item.session_id !== 'string' ||
      !item.session_id ||
      seen.has(item.session_id) ||
      typeof item.activity_label !== 'string' ||
      !item.activity_label.trim() ||
      (item.origin !== 'planned' && item.origin !== 'spontaneous') ||
      !['completed_as_planned', 'completed_adapted', 'completed_spontaneous', 'cancelled'].includes(
        String(item.result_status),
      ) ||
      !actualIsoDay(item.display_date) ||
      !nullablePositiveInteger(item.duration_minutes) ||
      !nullablePositiveInteger(item.distance_meters) ||
      !nullableFeeling(item.feeling_score) ||
      typeof item.was_moved !== 'boolean' ||
      typeof item.used_plan_b !== 'boolean' ||
      (item.company !== null && !['solo', 'duo', 'group'].includes(String(item.company))) ||
      !Array.isArray(item.reason_labels) ||
      !item.reason_labels.every(
        (label: unknown) => typeof label === 'string' && Boolean(label.trim()),
      )
    ) {
      throw new Error('history_projection_unconfirmed');
    }
    seen.add(item.session_id);
  }
  return value as HistoryRow[];
}
