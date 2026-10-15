/** Pure optimistic-concurrency decision for a user-local draft. */
export function mayReplaceDraft(
  existing: { userId: string; revisionToken?: string } | undefined,
  userId: string,
  expectedRevision: string | null,
): boolean {
  if (!userId || existing && existing.userId !== userId) return false;
  // Old drafts, created before revision tracking, have no token.
  return (existing?.revisionToken ?? null) === expectedRevision;
}

export type DraftWriteOutcome =
  | { status: 'saved'; revisionToken: string }
  | { status: 'conflict' }
  | { status: 'privacy_changed' };
