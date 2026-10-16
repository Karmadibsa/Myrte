import type { OfflineMutation, OfflineMutationStatus } from './drafts';
import { readOwnedLocalQueue } from './queue-read';

/**
 * Only the status leaves this helper; no notes, user IDs or replay tokens.
 * All unsettled statuses count, including conflicts and failed operations.
 */
export function pendingSessionResultStatus(
  entries: Pick<OfflineMutation, 'kind' | 'userId' | 'payload' | 'status' | 'updatedAt'>[],
  userId: string,
  sessionId: string,
): OfflineMutationStatus | null {
  const matching = entries
    .filter((item) => {
      if (item.kind !== 'record_session_result' || item.userId !== userId
        || !item.payload || typeof item.payload !== 'object' || Array.isArray(item.payload)) {
        return false;
      }
      return (item.payload as { sessionId?: unknown }).sessionId === sessionId;
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return matching[0]?.status ?? null;
}

export async function getUnsettledSessionResultStatus(
  userId: string,
  sessionId: string,
): Promise<OfflineMutationStatus | null> {
  if (!userId || !sessionId) throw new Error('session_result_queue_requires_identity');
  const rows = await readOwnedLocalQueue(userId);
  return pendingSessionResultStatus(rows, userId, sessionId);
}
