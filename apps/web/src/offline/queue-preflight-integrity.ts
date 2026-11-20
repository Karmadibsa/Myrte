import type { OfflineMutation, OfflineMutationKind } from './drafts';

const knownKinds = new Set<OfflineMutationKind>([
  'create_planned_session',
  'create_spontaneous_session',
  'record_session_result',
  'submit_weekly_review',
]);

/**
 * IndexedDB is a persistence boundary. A record written by an older build,
 * extension, or interrupted migration may not match the TypeScript type.
 * The missing/unknown kind could mask any of the user's queued requests.
 *
 * A pure preflight check must refuse to infer "no matching request" from
 * a queue whose owned record cannot even identify its operation kind.
 */
export function assertKnownOwnedQueueKinds(
  rows: Pick<OfflineMutation, 'userId' | 'kind'>[],
  ownerId: string,
): void {
  if (!ownerId) throw new Error('local_queue_preflight_missing_owner');
  for (const row of rows) {
    if (row.userId === ownerId && !knownKinds.has(row.kind)) {
      throw new Error('local_queue_preflight_unknown_kind');
    }
  }
}

/**
 * A session result is a business-level one-shot intent. Its queue ID contains
 * a request UUID; two tabs may legitimately have DIFFERENT UUIDs for the
 * SAME session after racing between preflight and enqueue.
 *
 * Run this check INSIDE the same Dexie readwrite transaction as the insert.
 * It intentionally refuses a row with an unreadable session ID, because that
 * unknown row may already represent the requested session.
 */
export function assertNoOtherQueuedSessionResult(
  rows: Pick<OfflineMutation, 'id' | 'userId' | 'kind' | 'payload'>[],
  ownerId: string,
  queuedId: string,
  sessionId: string,
): void {
  if (!ownerId || !queuedId || !sessionId) {
    throw new Error('offline_mutation_id_reused_with_different_payload');
  }
  for (const row of rows) {
    if (row.userId !== ownerId || row.id === queuedId) continue;
    if (!knownKinds.has(row.kind)) {
      throw new Error('offline_mutation_id_reused_with_different_payload');
    }
    if (row.kind !== 'record_session_result') continue;
    const payload = row.payload;
    if (
      !payload ||
      typeof payload !== 'object' ||
      Array.isArray(payload) ||
      typeof (payload as { sessionId?: unknown }).sessionId !== 'string' ||
      !(payload as { sessionId: string }).sessionId ||
      (payload as { sessionId: string }).sessionId === sessionId
    ) {
      throw new Error('offline_mutation_id_reused_with_different_payload');
    }
  }
}
