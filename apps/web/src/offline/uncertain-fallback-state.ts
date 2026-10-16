import type { OfflineMutation } from './drafts';

/**
 * A lost direct-RPC response must never mutate a queue claim that may still
 * be in flight, or replace an already identified server conflict. The
 * decision only uses metadata; the original payload, creation time and
 * expiry remain untouched.
 */
export function uncertainFallbackAction(
  row: Pick<OfflineMutation,
    'status' | 'lastError' | 'dispatchAttempted' | 'uncertainServerOutcome'
  >,
): 'quarantine' | 'unchanged' | 'collision' {
  if (row.status === 'syncing' || row.status === 'conflict') return 'collision';

  if (row.status === 'failed'
    && row.lastError === 'rpc_unconfirmed'
    && row.dispatchAttempted === true
    && row.uncertainServerOutcome === true) {
    return 'unchanged';
  }

  // A pending/failed entry with an identical idempotency key may now refer
  // to a direct RPC whose reply was lost. Stop automatic replay and retain
  // that exact request for explicit read-only confirmation.
  return 'quarantine';
}
