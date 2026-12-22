/** Read-only JSONB envelope returned by public.get_home_summary().
 * A malformed response is not evidence that the user's week is empty. */
export type HomeSummary = {
  today: string;
  planned_next: Array<{
    id: string;
    activity_label?: string;
    plan_b_description?: string | null;
    planned_date: string | null;
    planned_time: string | null;
    planned_moment?: string | null;
    planned_week_start: string | null;
  }>;
  pending_results: Array<{
    id: string;
    activity_label?: string;
    planned_date: string;
    planned_time: string | null;
  }>;
  weekly_review_completed: boolean;
  latest_new_trend: null | {
    id: string;
    title: string;
    statement: string;
    numerator: number | null;
    denominator: number | null;
  };
  study_actions: Array<{
    id: string;
    action_type: string;
    due_at: string | null;
    status: 'available';
  }>;
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A real calendar day, not just a date-looking string such as 2026-02-31. */
function isoDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function timeOrNull(value: unknown): value is string | null {
  return (
    value === null ||
    (typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value))
  );
}

function plannedNext(value: unknown): boolean {
  if (
    !record(value) ||
    typeof value.id !== 'string' ||
    !value.id ||
    !timeOrNull(value.planned_time)
  )
    return false;
  const date = value.planned_date;
  const week = value.planned_week_start;
  return (
    (date === null || isoDay(date)) &&
    (week === null || isoDay(week)) &&
    (date !== null || week !== null)
  );
}

function pendingResult(value: unknown): boolean {
  // The SQL selects only overdue planned sessions with a non-null planned_date.
  return (
    record(value) &&
    typeof value.id === 'string' &&
    Boolean(value.id) &&
    isoDay(value.planned_date) &&
    timeOrNull(value.planned_time)
  );
}

function studyAction(value: unknown): boolean {
  return (
    record(value) &&
    typeof value.id === 'string' &&
    Boolean(value.id) &&
    typeof value.action_type === 'string' &&
    Boolean(value.action_type) &&
    value.status === 'available' &&
    (value.due_at === null ||
      (typeof value.due_at === 'string' && Number.isFinite(Date.parse(value.due_at))))
  );
}

function trend(value: unknown): boolean {
  return (
    value === null ||
    (record(value) &&
      typeof value.id === 'string' &&
      Boolean(value.id) &&
      typeof value.title === 'string' &&
      Boolean(value.title) &&
      typeof value.statement === 'string' &&
      Boolean(value.statement) &&
      (value.numerator === null ||
        (typeof value.numerator === 'number' && Number.isFinite(value.numerator))) &&
      (value.denominator === null ||
        (typeof value.denominator === 'number' && Number.isFinite(value.denominator))))
  );
}

function uniqueSessionIds(values: unknown[]): boolean {
  const seen = new Set<string>();
  return values.every((value) => {
    if (!record(value) || typeof value.id !== 'string' || seen.has(value.id)) return false;
    seen.add(value.id);
    return true;
  });
}

export function requireHomeSummary(data: unknown): HomeSummary {
  if (
    !record(data) ||
    !isoDay(data.today) ||
    typeof data.weekly_review_completed !== 'boolean' ||
    !Array.isArray(data.planned_next) ||
    !data.planned_next.every(plannedNext) ||
    !Array.isArray(data.pending_results) ||
    !data.pending_results.every(pendingResult) ||
    !uniqueSessionIds([...data.pending_results, ...data.planned_next]) ||
    !Array.isArray(data.study_actions) ||
    !data.study_actions.every(studyAction) ||
    !uniqueSessionIds(data.study_actions) ||
    !trend(data.latest_new_trend)
  ) {
    throw new Error('home_summary_unconfirmed');
  }
  return data as HomeSummary;
}
