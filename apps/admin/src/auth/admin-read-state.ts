export type AdminReadPhase = 'loading' | 'ready' | 'error';

export type AdminReadState<T> = {
  userId: string | null;
  authSession: object | null;
  /** A non-secret identifier for a specific route, week or query. */
  requestKey: string;
  /** Monotonic reload generation; retries must not flash the old result. */
  requestRevision: number;
  phase: AdminReadPhase;
  data: T | null;
  error: string | null;
};

/**
 * Effects clear stale state AFTER rendering. Check user, session, query key
 * and retry generation DURING rendering so neither old participant data nor
 * a prior week's research data can appear under a new query.
 */
export function visibleAdminRead<T>(
  userId: string | null,
  authSession: object | null,
  state: AdminReadState<T>,
  requestKey: string,
  requestRevision: number,
): AdminReadState<T> {
  if (
    !userId ||
    !authSession ||
    state.userId !== userId ||
    state.authSession !== authSession ||
    state.requestKey !== requestKey ||
    state.requestRevision !== requestRevision
  ) {
    return {
      userId,
      authSession,
      requestKey,
      requestRevision,
      phase: 'loading',
      data: null,
      error: null,
    };
  }
  if (state.phase !== 'ready') {
    return { ...state, data: null };
  }
  return state;
}
