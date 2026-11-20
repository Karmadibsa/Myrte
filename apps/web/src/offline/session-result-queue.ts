import type { OfflineMutation, OfflineMutationStatus } from './drafts';
import { readOwnedLocalQueue } from './queue-read';
import { assertKnownOwnedQueueKinds } from './queue-preflight-integrity';

/**
 * Only the status leaves this helper; no notes, user IDs or replay tokens.
 * All unsettled statuses count, including conflicts and failed operations.
 */
export function pendingSessionResultStatus(
  entries: Pick<OfflineMutation, 'kind' | 'userId' | 'payload' | 'status' | 'updatedAt'>[],
  userId: string,
  sessionId: string,
): OfflineMutationStatus | null {
  assertKnownOwnedQueueKinds(entries, userId);
  const allowed = new Set<OfflineMutationStatus>(['pending', 'syncing', 'conflict', 'failed']);
  const matching: typeof entries = [];
  for (const item of entries) {
    if (item.userId !== userId || item.kind !== 'record_session_result') continue;
    if (
      !item.payload ||
      typeof item.payload !== 'object' ||
      Array.isArray(item.payload) ||
      typeof (item.payload as { sessionId?: unknown }).sessionId !== 'string' ||
      !(item.payload as { sessionId: string }).sessionId ||
      !allowed.has(item.status) ||
      typeof item.updatedAt !== 'string' ||
      !Number.isFinite(Date.parse(item.updatedAt))
    ) {
      // This record may hold the only evidence of a session result already
      // sent. A corrupted session ID does not prove that no request exists.
      throw new Error('session_result_queue_unreadable');
    }
    if ((item.payload as { sessionId: string }).sessionId === sessionId) {
      matching.push(item);
    }
  }
  matching.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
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
