import type { OfflineMutation, OfflineMutationStatus } from './drafts';
import { readOwnedLocalQueue } from './queue-read';
import { assertKnownOwnedQueueKinds } from './queue-preflight-integrity';

type CreationKind = 'create_planned_session' | 'create_spontaneous_session';

/**
 * A creation draft may still exist after its exact original request has been
 * queued. A failed guarded cleanup is not permission to send the same UUID
 * via a second, direct RPC: the queue owns that intent.
 *
 * Return only its status; never expose a queued payload to the screen.
 */
export function pendingCreationRequestStatus(
  entries: Pick<OfflineMutation, 'kind' | 'userId' | 'payload' | 'status' | 'updatedAt'>[],
  userId: string,
  kind: CreationKind,
  clientRequestId: string,
): OfflineMutationStatus | null {
  if (!userId || !clientRequestId) return null;
  assertKnownOwnedQueueKinds(entries, userId);
  const statuses = new Set<OfflineMutationStatus>(['pending', 'syncing', 'failed', 'conflict']);
  const matches: typeof entries = [];
  for (const item of entries) {
    // The queue reader is already owner-scoped; enforce this again because
    // this pure helper may also be invoked with a mixed-account snapshot.
    if (item.userId !== userId || item.kind !== kind) continue;
    if (
      !item.payload ||
      typeof item.payload !== 'object' ||
      Array.isArray(item.payload) ||
      typeof (item.payload as { clientRequestId?: unknown }).clientRequestId !== 'string' ||
      !(item.payload as { clientRequestId: string }).clientRequestId ||
      !statuses.has(item.status) ||
      typeof item.updatedAt !== 'string' ||
      !Number.isFinite(Date.parse(item.updatedAt))
    ) {
      // A malformed owned entry might BE the original request. Never
      // interpret its unreadable identity as proof that no request exists.
      throw new Error('creation_queue_unreadable');
    }
    if ((item.payload as { clientRequestId: string }).clientRequestId === clientRequestId) {
      matches.push(item);
    }
  }
  matches.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return matches[0]?.status ?? null;
}

/** Read-only, owner-scoped preflight immediately before any creation RPC. */
export async function getPendingCreationRequestStatus(
  userId: string,
  kind: CreationKind,
  clientRequestId: string,
): Promise<OfflineMutationStatus | null> {
  if (
    !userId ||
    !clientRequestId ||
    (kind !== 'create_planned_session' && kind !== 'create_spontaneous_session')
  ) {
    throw new Error('creation_queue_invalid_identity');
  }
  return pendingCreationRequestStatus(
    await readOwnedLocalQueue(userId),
    userId,
    kind,
    clientRequestId,
  );
}
