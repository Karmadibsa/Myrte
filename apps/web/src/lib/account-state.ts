/**
 * A view's cached data is private to the identity that fetched it. React
 * can render the new Auth user before an old fetch effect has been cleaned
 * up, so scoping happens during render, not only in useEffect.
 */
export function visibleAccountState<
  T extends { userId: string | null },
  E extends { userId: string | null } = T,
>(stored: T, activeUserId: string | null, emptyState: E): T | E {
  return activeUserId && stored.userId === activeUserId ? stored : emptyState;
}
