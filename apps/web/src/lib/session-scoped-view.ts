/**
 * For mutable private views that do not use usePrivateRead, keep data bound
 * to the exact Auth session, not merely to user.id. Called during render
 * before effect cleanup can reset the previously displayed account.
 */
export function visibleSessionView<
  T extends {
    userId: string | null;
    authSession: object | null;
  },
  E extends {
    userId: string | null;
    authSession: object | null;
  } = T,
>(stored: T, ownerId: string | null, session: object | null, emptyState: E): T | E {
  return ownerId && session && stored.userId === ownerId && stored.authSession === session
    ? stored
    : emptyState;
}

/**
 * Async status flags (sync spinner, local-read error, manual-action error)
 * must obey the same Auth-instance boundary as sensitive queue snapshots.
 * A same-UID JWT refresh must hide the previous flag before effect cleanup.
 */
export function hasVisibleSessionFlag(
  flag: { userId: string; authSession: object } | null,
  userId: string | null,
  session: object | null,
): boolean {
  return Boolean(
    flag && userId && session && flag.userId === userId && flag.authSession === session,
  );
}
