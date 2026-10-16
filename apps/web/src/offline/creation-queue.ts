import type { OfflineMutation, OfflineMutationStatus } from './drafts';
import { readOwnedLocalQueue } from './queue-read';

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
  const matches = entries.filter((item) => {
    if (item.kind !== kind || item.userId !== userId
      || !item.payload || typeof item.payload !== 'object' || Array.isArray(item.payload)) {
      return false;
    }
    return (item.payload as { clientRequestId?: unknown }).clientRequestId === clientRequestId;
  }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return matches[0]?.status ?? null;
}

/** Read-only, owner-scoped preflight immediately before any creation RPC. */
export async function getPendingCreationRequestStatus(
  userId: string,
  kind: CreationKind,
  clientRequestId: string,
): Promise<OfflineMutationStatus | null> {
  if (!userId || !clientRequestId
    || (kind !== 'create_planned_session' && kind !== 'create_spontaneous_session')) {
    throw new Error('creation_queue_invalid_identity');
  }
  return pendingCreationRequestStatus(await readOwnedLocalQueue(userId), userId, kind, clientRequestId);
}
