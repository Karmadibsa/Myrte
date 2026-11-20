import { describe, expect, it } from 'vitest';
import { interruptedReplayReviewUpdate } from './interrupted-replay';

describe('interrupted offline replay recovery', () => {
  it('keeps a crashed claim for manual reconciliation rather than automatic replay', () => {
    const update = interruptedReplayReviewUpdate(
      { attemptCount: 2 },
      '2026-10-16T07:00:00.000Z',
      'fresh-revision',
    );
    expect(update).toEqual({
      status: 'failed',
      lastError: 'rpc_unconfirmed',
      attemptCount: 3,
      dispatchAttempted: true,
      uncertainServerOutcome: true,
      claimToken: undefined,
      actionRevision: 'fresh-revision',
      updatedAt: '2026-10-16T07:00:00.000Z',
    });
    expect(update).not.toHaveProperty('payload');
    expect(update).not.toHaveProperty('expiresAt');
  });

  it('treats a zero-attempt syncing claim as potentially sent', () => {
    const update = interruptedReplayReviewUpdate(
      { attemptCount: 0 },
      '2026-10-16T07:05:00.000Z',
      'another-revision',
    );
    expect(update.status).toBe('failed');
    expect(update.lastError).toBe('rpc_unconfirmed');
    expect(update.attemptCount).toBe(1);
    expect(update.dispatchAttempted).toBe(true);
    expect(update.uncertainServerOutcome).toBe(true);
  });
});
