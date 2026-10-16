/** A relation view is private to both the connected account and the selected friendship. */
export function visibleRelationState<T extends { userId: string | null; relationId: string | null }>(
  stored: T,
  userId: string | null,
  relationId: string | null,
  empty: T,
): T {
  return userId && relationId && stored.userId === userId && stored.relationId === relationId
    ? stored : empty;
}
