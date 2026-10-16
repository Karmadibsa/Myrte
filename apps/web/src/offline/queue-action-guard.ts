import type { OfflineMutation } from './drafts';

/**
 * Minimal opaque proof of which local queue revision an action was offered for.
 * Never include a payload or account identifier in a rendered label.
 */
export type QueueActionSnapshot = Pick<OfflineMutation,
  'kind' | 'status' | 'createdAt' | 'updatedAt' | 'attemptCount'
  | 'lastError' | 'actionRevision'
>;

/**
 * Capture the exact revision seen during a read-only queue preflight.
 * The token and metadata contain no user-entered text.
 */
export function snapshotQueueAction(row: QueueActionSnapshot): QueueActionSnapshot {
  return {
    kind: row.kind,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    attemptCount: row.attemptCount,
    lastError: row.lastError,
    actionRevision: row.actionRevision,
  };
}

export function isCurrentQueueAction(
  current: OfflineMutation | undefined,
  userId: string,
  id: string,
  offered: QueueActionSnapshot,
): boolean {
  return Boolean(current
    && userId.length > 0
    && current.userId === userId
    && current.id === id
    && current.kind === offered.kind
    && current.status === offered.status
    && current.createdAt === offered.createdAt
    && current.updatedAt === offered.updatedAt
    && current.attemptCount === offered.attemptCount
    && current.lastError === offered.lastError
    && current.actionRevision === offered.actionRevision);
}
