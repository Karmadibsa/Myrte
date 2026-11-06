import type { OfflineMutation } from './drafts';
import { normalizeStoredOfflineError } from './error-codes';

/**
 * A deliberately preserved HTTP request with a lost/ambiguous response must
 * be reconciled in read-only mode, not automatically submitted a second time.
 * This is distinct from an operation created entirely while offline.
 */
export function requiresUncertainReplayReview(
  row: Pick<OfflineMutation, 'status' | 'uncertainServerOutcome'> &
    Partial<Pick<OfflineMutation, 'dispatchAttempted' | 'lastError'>>,
): boolean {
  return (
    row.status === 'pending' &&
    (row.uncertainServerOutcome === true ||
      row.dispatchAttempted === true ||
      (row.dispatchAttempted !== false &&
        normalizeStoredOfflineError(row.lastError) === 'network_error'))
  );
}

/** Legacy failed network writes may already have committed remotely. */
export function requiresLegacyFailedNetworkReview(
  row: Pick<OfflineMutation, 'status' | 'dispatchAttempted' | 'lastError'>,
): boolean {
  return (
    row.status === 'failed' &&
    row.dispatchAttempted !== false &&
    normalizeStoredOfflineError(row.lastError) === 'network_error'
  );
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
