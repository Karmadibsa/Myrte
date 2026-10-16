/**
 * get_home_summary() returns a JSONB object (not a set of rows). Treat an
 * invalid/missing envelope as a failed read; otherwise the user might see
 * "nothing to do" when the server response was actually incomplete.
 */
export type HomeSummary = {
  today: string;
  planned_next: Array<{
    id: string; planned_date: string | null;
    planned_time: string | null; planned_week_start: string | null;
  }>;
  pending_results: Array<{
    id: string; planned_date: string | null; planned_time: string | null;
  }>;
  weekly_review_completed: boolean;
  latest_new_trend: null | {
    id: string; title: string; statement: string;
    numerator: number | null; denominator: number | null;
  };
  study_actions: Array<{
    id: string; action_type: string; due_at: string | null; status: string;
  }>;
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringOrNull(value: unknown): value is string | null {
  return typeof value === 'string' || value === null;
}

function sessionRow(value: unknown): boolean {
  if (!record(value)) return false;
  return typeof value.id === 'string'
    && stringOrNull(value.planned_date)
    && stringOrNull(value.planned_time);
}

function upcomingRow(value: unknown): boolean {
  return sessionRow(value) && record(value)
    && stringOrNull(value.planned_week_start);
}

function studyAction(value: unknown): boolean {
  return record(value) && typeof value.id === 'string'
    && typeof value.action_type === 'string'
    && typeof value.status === 'string'
    && stringOrNull(value.due_at);
}

function trend(value: unknown): boolean {
  return value === null || (record(value)
    && typeof value.id === 'string'
    && typeof value.title === 'string'
    && typeof value.statement === 'string'
    && (typeof value.numerator === 'number' || value.numerator === null)
    && (typeof value.denominator === 'number' || value.denominator === null));
}

export function requireHomeSummary(data: unknown): HomeSummary {
  if (!record(data)
    || typeof data.today !== 'string'
    || typeof data.weekly_review_completed !== 'boolean'
    || !Array.isArray(data.planned_next)
    || !data.planned_next.every(upcomingRow)
    || !Array.isArray(data.pending_results)
    || !data.pending_results.every(sessionRow)
    || !Array.isArray(data.study_actions)
    || !data.study_actions.every(studyAction)
    || !trend(data.latest_new_trend)) {
    throw new Error('home_summary_unconfirmed');
  }
  return data as HomeSummary;
}
