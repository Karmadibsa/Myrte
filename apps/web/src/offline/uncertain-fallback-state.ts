import type { OfflineMutation } from './drafts';

/**
 * A lost direct-RPC response must never mutate a queue claim that may still
 * be in flight, or replace an already identified server conflict. The
 * decision only uses metadata; the original payload, creation time and
 * expiry remain untouched.
 */
export function uncertainFallbackAction(
  row: Pick<
    OfflineMutation,
    'status' | 'lastError' | 'dispatchAttempted' | 'uncertainServerOutcome'
  >,
): 'quarantine' | 'unchanged' | 'collision' {
  // IndexedDB is a persistence boundary, not a runtime type checker.
  // Unknown legacy/corrupt statuses must never be promoted into a valid row.
  if (row.status !== 'pending' && row.status !== 'failed') return 'collision';

  if (
    row.status === 'failed' &&
    row.lastError === 'rpc_unconfirmed' &&
    row.dispatchAttempted === true &&
    row.uncertainServerOutcome === true
  ) {
    return 'unchanged';
  }

  // A pending/failed entry with an identical idempotency key may now refer
  // to a direct RPC whose reply was lost. Stop automatic replay and retain
  // that exact request for explicit read-only confirmation.
  return 'quarantine';
}

/**
 * Reusing the same request UUID is safe only while it is an entirely local,
 * undispatched pending intent. A finished/conflicting/uncertain queue row
 * must never be acknowledged to the form as a fresh pending submission.
 */
export function canAcknowledgeExistingOfflineRequest(
  row: Pick<
    OfflineMutation,
    'status' | 'attemptCount' | 'lastError' | 'dispatchAttempted' | 'uncertainServerOutcome'
  >,
): boolean {
  return (
    row.status === 'pending' &&
    row.attemptCount === 0 &&
    row.dispatchAttempted === false &&
    row.uncertainServerOutcome === false &&
    row.lastError === undefined
  );
}
