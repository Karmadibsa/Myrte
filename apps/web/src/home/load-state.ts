/**
 * Protect account-specific home summaries against stale async responses.
 * Data loaded for account A must never be visible during account B's first
 * render, even before React useEffect has cleared a previous request.
 */
export type HomeLoadState<T> = {
  userId: string | null;
  data: T | null;
  error: string | null;
  loading: boolean;
};

export function currentHomeLoadState<T>(
  state: HomeLoadState<T>,
  visibleUserId: string | null,
): HomeLoadState<T> {
  if (visibleUserId && state.userId === visibleUserId) return state;
  return { userId: visibleUserId, data: null, error: null, loading: true };
}
