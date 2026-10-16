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
