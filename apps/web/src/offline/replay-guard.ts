import type { OfflineMutation } from './drafts';

/** Whether a late network response is still allowed to mutate local state. */
export function canFinalizeReplay(
  item: Pick<OfflineMutation, 'userId' | 'status' | 'claimToken'> | undefined,
  expectedUserId: string,
  expectedToken: string,
  startedEpoch: number,
  currentEpoch: number,
): boolean {
  return Boolean(
    item &&
    expectedUserId.length > 0 &&
    expectedToken.length > 0 &&
    startedEpoch === currentEpoch &&
    item.userId === expectedUserId &&
    item.status === 'syncing' &&
    item.claimToken === expectedToken,
  );
}

/** A reclaimed row must never be modified by an older request's response. */
export function shouldContinueReplay(
  userId: string,
  sessionUserId: string | null | undefined,
  startedEpoch: number,
  currentEpoch: number,
) {
  return userId.length > 0 && userId === sessionUserId && startedEpoch === currentEpoch;
}

/**
 * A pending release is only possible when session verification rejected the
 * claim BEFORE replay() was invoked. Other outcomes retain dispatch history.
 */
export function replayFinalizationFlags(
  previous: Pick<OfflineMutation, 'dispatchAttempted' | 'uncertainServerOutcome'>,
  outcome: 'pending' | 'failed' | 'conflict',
  lastError?: string,
) {
  return {
    dispatchAttempted: outcome === 'pending' ? false : previous.dispatchAttempted,
    uncertainServerOutcome:
      lastError === 'rpc_unconfirmed' ? true : previous.uncertainServerOutcome,
  };
}

/**
 * A queued request belongs to the JWT under which this particular flush
 * started, not just the Supabase user. A refreshed token for the same UID
 * cannot authorize finalizing the old RPC result.
 *
 * Do not persist, expose or log accessToken in IndexedDB or React state.
 */
export type ReplayAuthScope = { ownerId: string; accessToken: string };

export function isCurrentReplayAuthSession(
  scope: ReplayAuthScope,
  session: { user?: { id?: string }; access_token?: string } | null | undefined,
): boolean {
  return Boolean(
    scope.ownerId &&
    scope.accessToken &&
    session &&
    session.user?.id === scope.ownerId &&
    session.access_token === scope.accessToken,
  );
}
