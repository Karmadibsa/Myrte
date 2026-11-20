import type { OfflineMutation } from './drafts';

/**
 * An interrupted syncing claim may have reached Supabase even without a
 * response. After the stale-claim grace period, preserve the exact original
 * attempt for read-only reconciliation rather than issuing another RPC.
 *
 * This object is applied inside the same Dexie write transaction that found
 * the stale row. Never extend its expiry: the existing seven-day policy wins.
 */
export function interruptedReplayReviewUpdate(
  item: Pick<OfflineMutation, 'attemptCount'>,
  recoveredAt: string,
  actionRevision: string,
) {
  return {
    status: 'failed' as const,
    lastError: 'rpc_unconfirmed' as const,
    attemptCount: item.attemptCount + 1,
    dispatchAttempted: true,
    uncertainServerOutcome: true,
    claimToken: undefined,
    actionRevision,
    updatedAt: recoveredAt,
  };
}
