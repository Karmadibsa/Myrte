/**
 * For mutable private views that do not use usePrivateRead, keep data bound
 * to the exact Auth session, not merely to user.id. Called during render
 * before effect cleanup can reset the previously displayed account.
 */
export function visibleSessionView<T extends {
  userId: string | null;
  authSession: object | null;
}>(
  stored: T,
  ownerId: string | null,
  session: object | null,
  emptyState: T,
): T {
  return ownerId && session && stored.userId === ownerId
    && stored.authSession === session
    ? stored
    : emptyState;
}
