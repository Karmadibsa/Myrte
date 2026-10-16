export type AdminWeekResult<T> = {
  weekStart: string | null;
  phase: 'loading' | 'ready' | 'error';
  rows: T[];
  error: string | null;
};

/** Reject last week's participant-level data before a changed date effect runs. */
export function currentAdminWeekResult<T>(
  requestedWeek: string,
  result: AdminWeekResult<T>,
): AdminWeekResult<T> {
  if (!requestedWeek || result.weekStart !== requestedWeek) {
    return { weekStart: requestedWeek, phase: 'loading', rows: [], error: null };
  }
  if (result.phase !== 'ready') return { ...result, rows: [] };
  return result;
}
