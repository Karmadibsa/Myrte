import { describe, expect, it } from 'vitest';
import {
  quarantineUncertainReplay,
  requiresLegacyFailedNetworkReview,
  requiresUncertainReplayReview,
} from './uncertain-replay';

describe('quarantine after a lost direct RPC response', () => {
  it('requires read-only verification only for explicitly uncertain pending operations', () => {
    expect(requiresUncertainReplayReview({ status: 'pending', uncertainServerOutcome: true })).toBe(
      true,
    );
    expect(
      requiresUncertainReplayReview({ status: 'pending', uncertainServerOutcome: false }),
    ).toBe(false);
    expect(
      requiresUncertainReplayReview({ status: 'pending', uncertainServerOutcome: undefined }),
    ).toBe(false);
    expect(requiresUncertainReplayReview({ status: 'syncing', uncertainServerOutcome: true })).toBe(
      false,
    );
    expect(requiresUncertainReplayReview({ status: 'failed', uncertainServerOutcome: true })).toBe(
      false,
    );
  });

  it('protects older pending entries that may have left the device', () => {
    expect(
      requiresUncertainReplayReview({
        status: 'pending',
        uncertainServerOutcome: false,
        dispatchAttempted: true,
      }),
    ).toBe(true);
    expect(
      requiresUncertainReplayReview({
        status: 'pending',
        uncertainServerOutcome: false,
        dispatchAttempted: false,
      }),
    ).toBe(false);
    expect(
      requiresUncertainReplayReview({
        status: 'pending',
        uncertainServerOutcome: undefined,
        dispatchAttempted: undefined,
        lastError: 'Failed to fetch',
      }),
    ).toBe(true);
    expect(
      requiresLegacyFailedNetworkReview({
        status: 'failed',
        dispatchAttempted: true,
        lastError: 'network_error',
      }),
    ).toBe(true);
    expect(
      requiresLegacyFailedNetworkReview({
        status: 'failed',
        dispatchAttempted: false,
        lastError: 'network_error',
      }),
    ).toBe(false);
  });

  it('keeps the original idempotency payload and expiry unchanged by updating only metadata', () => {
    const update = quarantineUncertainReplay(
      { attemptCount: 0 },
      '2026-10-16T09:00:00Z',
      'new-version',
    );
    expect(update).toEqual({
      status: 'failed',
      lastError: 'rpc_unconfirmed',
      uncertainServerOutcome: true,
      dispatchAttempted: true,
      claimToken: undefined,
      attemptCount: 1,
      actionRevision: 'new-version',
      updatedAt: '2026-10-16T09:00:00Z',
    });
    expect(update).not.toHaveProperty('payload');
    expect(update).not.toHaveProperty('expiresAt');
    expect(quarantineUncertainReplay({ attemptCount: 3 }, 'now', 'v').attemptCount).toBe(3);
  });
});
