export type AdminReadState<T> = {
  userId: string | null;
  authSession: object | null;
  phase: 'loading' | 'ready' | 'error';
  data: T | null;
  error: string | null;
};

/**
 * A React effect cannot clear state until after the first render following a
 * session switch. Derive a safe snapshot synchronously during render instead.
 * Failed/incomplete requests never masquerade as empty successful results.
 */
export function visibleAdminRead<T>(
  userId: string | null,
  authSession: object | null,
  state: AdminReadState<T>,
): AdminReadState<T> {
  if (!userId || !authSession || state.userId !== userId
    || state.authSession !== authSession) {
    return { userId, authSession, phase: 'loading', data: null, error: null };
  }
  if (state.phase !== 'ready') {
    return { ...state, data: null };
  }
  return state;
}
