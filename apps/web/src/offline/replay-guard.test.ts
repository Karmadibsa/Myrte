import { describe, expect, it } from 'vitest';
import { canFinalizeReplay, shouldContinueReplay } from './replay-guard';

const original = {
  userId: 'first-user',
  status: 'syncing' as const,
  claimToken: 'claim-from-first-attempt',
};

describe('offline replay finalization safety', () => {
  it('accepts the response only while the same exact claim is active', () => {
    expect(canFinalizeReplay(original, 'first-user', 'claim-from-first-attempt', 3, 3))
      .toBe(true);
  });

  it('refuses a late response from an older claim after a crash recovery', () => {
    const reclaimed = { ...original, claimToken: 'newer-claim-token' };
    expect(canFinalizeReplay(reclaimed, 'first-user', 'claim-from-first-attempt', 3, 3))
      .toBe(false);
    expect(canFinalizeReplay(reclaimed, 'first-user', 'newer-claim-token', 3, 3))
      .toBe(true);
  });

  it('cannot finalize a row after logout, deletion, conflict or account switch', () => {
    expect(canFinalizeReplay(original, 'first-user', original.claimToken, 3, 4))
      .toBe(false);
    expect(canFinalizeReplay(undefined, 'first-user', original.claimToken, 3, 3))
      .toBe(false);
    expect(canFinalizeReplay({ ...original, status: 'pending' }, 'first-user', original.claimToken, 3, 3))
      .toBe(false);
    expect(canFinalizeReplay({ ...original, status: 'conflict' }, 'first-user', original.claimToken, 3, 3))
      .toBe(false);
    expect(canFinalizeReplay(original, 'second-user', original.claimToken, 3, 3))
      .toBe(false);
    expect(canFinalizeReplay(original, '', original.claimToken, 3, 3))
      .toBe(false);
    expect(canFinalizeReplay(original, 'first-user', '', 3, 3))
      .toBe(false);
  });

  it('aborts the next network request when Auth changes during an awaited step', () => {
    expect(shouldContinueReplay('first-user', 'first-user', 3, 3)).toBe(true);
    expect(shouldContinueReplay('first-user', 'second-user', 3, 3)).toBe(false);
    expect(shouldContinueReplay('first-user', null, 3, 3)).toBe(false);
    expect(shouldContinueReplay('first-user', 'first-user', 3, 4)).toBe(false);
  });
});
