import type { OfflineMutation } from './drafts';

/**
 * A deliberately preserved HTTP request with a lost/ambiguous response must
 * be reconciled in read-only mode, not automatically submitted a second time.
 * This is distinct from an operation created entirely while offline.
 */
export function requiresUncertainReplayReview(
  row: Pick<OfflineMutation, 'status' | 'uncertainServerOutcome'>,
): boolean {
  return row.status === 'pending' && row.uncertainServerOutcome === true;
}

/** Preserve the original payload, request UUID, creation and expiry dates. */
export function quarantineUncertainReplay(
  row: Pick<OfflineMutation, 'attemptCount'>,
  updatedAt: string,
  actionRevision: string,
) {
  return {
    status: 'failed' as const,
    lastError: 'rpc_unconfirmed' as const,
    uncertainServerOutcome: true,
    dispatchAttempted: true,
    claimToken: undefined,
    attemptCount: Math.max(1, row.attemptCount),
    actionRevision,
    updatedAt,
  };
}
