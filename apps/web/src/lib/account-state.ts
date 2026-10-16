/**
 * A view's cached data is private to the identity that fetched it. React
 * can render the new Auth user before an old fetch effect has been cleaned
 * up, so scoping happens during render, not only in useEffect.
 */
export function visibleAccountState<T extends { userId: string | null }>(
  stored: T,
  activeUserId: string | null,
  emptyState: T,
): T {
  return activeUserId && stored.userId === activeUserId ? stored : emptyState;
}
