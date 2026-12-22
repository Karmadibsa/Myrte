import type { UpdatePlannedSessionInput } from '@myrte/domain';
import { confirmedRpcRow } from '../lib/rpc-confirmation';

function nullableText(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

/**
 * A successful HTTP response is not enough to discard a write-ahead draft.
 * SQL update_planned_session() returns public.sessions after the actual write.
 * Confirm the returned owner, planned session and exact edited fields.
 */
export function confirmedSessionEdit(
  data: unknown,
  ownerId: string,
  input: UpdatePlannedSessionInput,
): boolean {
  const row = confirmedRpcRow(data);
  if (!ownerId || !row) return false;
  const saved = row as Record<string, unknown>;
  const expectedDate = input.planningPrecision === 'week' ? null : (input.plannedDate ?? null);
  const expectedTime = input.planningPrecision === 'datetime' ? (input.plannedTime ?? null) : null;
  const expectedWeek = input.planningPrecision === 'week' ? (input.plannedWeekStart ?? null) : null;
  return (
    saved.user_id === ownerId &&
    saved.id === input.sessionId &&
    saved.origin === 'planned' &&
    saved.result_status === null &&
    typeof saved.updated_at === 'string' &&
    saved.updated_at.length > 0 &&
    saved.activity_type_id === input.activityTypeId &&
    saved.planning_precision === input.planningPrecision &&
    nullableText(saved.planned_date) &&
    saved.planned_date === expectedDate &&
    nullableText(saved.planned_time) &&
    (typeof saved.planned_time === 'string' ? saved.planned_time.slice(0, 5) : null) ===
      expectedTime &&
    nullableText(saved.planned_week_start) &&
    saved.planned_week_start === expectedWeek &&
    saved.planned_duration_minutes === (input.plannedDurationMinutes ?? null) &&
    saved.planned_distance_meters === (input.plannedDistanceMeters ?? null) &&
    saved.intention_note === (input.intentionNote?.trim() || null) &&
    (input.planBDescription === undefined || saved.plan_b_description === input.planBDescription) &&
    (input.plannedMoment === undefined || saved.planned_moment === input.plannedMoment)
  );
}
