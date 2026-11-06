import { describe, expect, it } from 'vitest';
import {
  canFinalizeReplay,
  isCurrentReplayAuthSession,
  replayFinalizationFlags,
  shouldContinueReplay,
} from './replay-guard';

const original = {
  userId: 'first-user',
  status: 'syncing' as const,
  claimToken: 'claim-from-first-attempt',
};

describe('offline replay finalization safety', () => {
  it('accepts the response only while the same exact claim is active', () => {
    expect(canFinalizeReplay(original, 'first-user', 'claim-from-first-attempt', 3, 3)).toBe(true);
  });

  it('refuses a late response from an older claim after a crash recovery', () => {
    const reclaimed = { ...original, claimToken: 'newer-claim-token' };
    expect(canFinalizeReplay(reclaimed, 'first-user', 'claim-from-first-attempt', 3, 3)).toBe(
      false,
    );
    expect(canFinalizeReplay(reclaimed, 'first-user', 'newer-claim-token', 3, 3)).toBe(true);
  });

  it('cannot finalize a row after logout, deletion, conflict or account switch', () => {
    expect(canFinalizeReplay(original, 'first-user', original.claimToken, 3, 4)).toBe(false);
    expect(canFinalizeReplay(undefined, 'first-user', original.claimToken, 3, 3)).toBe(false);
    expect(
      canFinalizeReplay(
        { ...original, status: 'pending' },
        'first-user',
        original.claimToken,
        3,
        3,
      ),
    ).toBe(false);
    expect(
      canFinalizeReplay(
        { ...original, status: 'conflict' },
        'first-user',
        original.claimToken,
        3,
        3,
      ),
    ).toBe(false);
    expect(canFinalizeReplay(original, 'second-user', original.claimToken, 3, 3)).toBe(false);
    expect(canFinalizeReplay(original, '', original.claimToken, 3, 3)).toBe(false);
    expect(canFinalizeReplay(original, 'first-user', '', 3, 3)).toBe(false);
  });

  it('aborts the next network request when Auth changes during an awaited step', () => {
    expect(shouldContinueReplay('first-user', 'first-user', 3, 3)).toBe(true);
    expect(shouldContinueReplay('first-user', 'second-user', 3, 3)).toBe(false);
    expect(shouldContinueReplay('first-user', null, 3, 3)).toBe(false);
    expect(shouldContinueReplay('first-user', 'first-user', 3, 4)).toBe(false);
  });
});

describe('replay outcome flags', () => {
  const claimed = { dispatchAttempted: true, uncertainServerOutcome: false };

  it('releases an unsent claim for later safe replay after pre-dispatch Auth failure', () => {
    expect(replayFinalizationFlags(claimed, 'pending')).toEqual({
      dispatchAttempted: false,
      uncertainServerOutcome: false,
    });
  });

  it('keeps ambiguous network writes frozen for read-only reconciliation', () => {
    expect(replayFinalizationFlags(claimed, 'failed', 'rpc_unconfirmed')).toEqual({
      dispatchAttempted: true,
      uncertainServerOutcome: true,
    });
  });

  it('does not erase dispatch history for a server-side conflict or rejection', () => {
    expect(replayFinalizationFlags(claimed, 'conflict', 'conflict')).toEqual(claimed);
    expect(replayFinalizationFlags(claimed, 'failed', 'offline_mutation_replay_failed')).toEqual(
      claimed,
    );
  });
});

describe('JWT-scoped offline flush (never store JWT in IndexedDB)', () => {
  const originalScope = { ownerId: 'first-user', accessToken: 'jwt-before-refresh' };

  it('accepts only the exact original credential of the queued flush', () => {
    expect(
      isCurrentReplayAuthSession(originalScope, {
        user: { id: 'first-user' },
        access_token: 'jwt-before-refresh',
      }),
    ).toBe(true);
  });

  it('rejects a token refresh or re-login of the SAME account', () => {
    expect(
      isCurrentReplayAuthSession(originalScope, {
        user: { id: 'first-user' },
        access_token: 'jwt-after-refresh',
      }),
    ).toBe(false);
  });

  it('rejects another account, logout and missing credential', () => {
    expect(
      isCurrentReplayAuthSession(originalScope, {
        user: { id: 'second-user' },
        access_token: 'jwt-before-refresh',
      }),
    ).toBe(false);
    expect(isCurrentReplayAuthSession(originalScope, null)).toBe(false);
    expect(
      isCurrentReplayAuthSession(originalScope, {
        user: { id: 'first-user' },
      }),
    ).toBe(false);
    expect(
      isCurrentReplayAuthSession(
        { ...originalScope, accessToken: '' },
        {
          user: { id: 'first-user' },
          access_token: 'jwt-before-refresh',
        },
      ),
    ).toBe(false);
  });

  it('keeps the existing pre-dispatch release rule separate from response proof', () => {
    expect(
      replayFinalizationFlags(
        {
          dispatchAttempted: true,
          uncertainServerOutcome: false,
        },
        'pending',
      ),
    ).toEqual({
      dispatchAttempted: false,
      uncertainServerOutcome: false,
    });
    expect(
      replayFinalizationFlags(
        {
          dispatchAttempted: true,
          uncertainServerOutcome: false,
        },
        'failed',
        'rpc_unconfirmed',
      ),
    ).toEqual({
      dispatchAttempted: true,
      uncertainServerOutcome: true,
    });
  });
});
