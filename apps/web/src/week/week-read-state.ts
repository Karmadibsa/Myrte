export type WeekSessionRow = {
  id: string;
  activity_type_id: string;
  origin: 'planned' | 'spontaneous';
  planning_precision: 'datetime' | 'date' | 'week' | null;
  planned_date: string | null;
  planned_time: string | null;
  planned_moment?: string | null;
  planned_week_start: string | null;
  actual_started_at: string | null;
  result_status: string | null;
  current_planning_state: string | null;
  created_at: string;
};

export type WeekReadState = {
  ownerId: string | null;
  authSession: object | null;
  weekStart: string | null;
  phase: 'loading' | 'ready' | 'error';
  rows: WeekSessionRow[];
  /** Zone used by get_week_sessions (profiles.timezone), never browser TZ. */
  timezone: string | null;
  error: string | null;
};

export function visibleWeekRead(
  state: WeekReadState,
  ownerId: string | null,
  authSession: object | null,
  weekStart: string,
): WeekReadState {
  if (
    !ownerId ||
    !authSession ||
    state.ownerId !== ownerId ||
    state.authSession !== authSession ||
    state.weekStart !== weekStart
  ) {
    return {
      ownerId,
      authSession,
      weekStart,
      phase: 'loading',
      rows: [],
      timezone: null,
      error: null,
    };
  }
  if (state.phase !== 'ready') return { ...state, rows: [], timezone: null };
  return state;
}

function isNullableText(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

export function requireWeekSessions(value: unknown): WeekSessionRow[] {
  if (!Array.isArray(value)) throw new Error('week_sessions_unconfirmed');
  const ids = new Set<string>();
  for (const entry of value) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new Error('week_sessions_unconfirmed');
    }
    const row = entry as Record<string, unknown>;
    if (
      typeof row.id !== 'string' ||
      !row.id ||
      ids.has(row.id) ||
      typeof row.activity_type_id !== 'string' ||
      !row.activity_type_id ||
      (row.origin !== 'planned' && row.origin !== 'spontaneous') ||
      ![null, 'datetime', 'date', 'week'].includes(row.planning_precision as string | null) ||
      !isNullableText(row.planned_date) ||
      !isNullableText(row.planned_time) ||
      !isNullableText(row.planned_week_start) ||
      !isNullableText(row.actual_started_at) ||
      (row.origin === 'spontaneous' &&
        (typeof row.actual_started_at !== 'string' ||
          !Number.isFinite(new Date(row.actual_started_at).getTime()))) ||
      ![
        null,
        'completed_as_planned',
        'completed_plus',
        'rest_decision',
        'completed_adapted',
        'completed_spontaneous',
        'cancelled',
      ].includes(row.result_status as string | null) ||
      !isNullableText(row.current_planning_state) ||
      typeof row.created_at !== 'string' ||
      !row.created_at
    ) {
      throw new Error('week_sessions_unconfirmed');
    }
    ids.add(row.id);
  }
  return value as WeekSessionRow[];
}
