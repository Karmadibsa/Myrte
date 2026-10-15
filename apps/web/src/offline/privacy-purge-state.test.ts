import { describe, expect, it } from 'vitest';
import { advanceRemotePrivacyPurge, canAccessLocalPrivacy } from './privacy-purge-state';

describe('cross-tab IndexedDB privacy purge gate', () => {
  const initial = { pending: 0, failed: false };

  it('keeps access suspended until every overlapping purge completes', () => {
    const first = advanceRemotePrivacyPurge(initial, 'start');
    const second = advanceRemotePrivacyPurge(first, 'start');
    expect(second.pending).toBe(2);
    expect(advanceRemotePrivacyPurge(second, 'complete')).toEqual({ pending: 1, failed: false });
    expect(advanceRemotePrivacyPurge(
      advanceRemotePrivacyPurge(second, 'complete'), 'complete',
    )).toEqual(initial);
  });

  it('latches a failed deletion even when later purges succeed', () => {
    const started = advanceRemotePrivacyPurge(initial, 'start');
    const failed = advanceRemotePrivacyPurge(started, 'failed');
    expect(failed).toEqual({ pending: 0, failed: true });
    expect(advanceRemotePrivacyPurge(
      advanceRemotePrivacyPurge(failed, 'start'), 'complete',
    )).toEqual(failed);
  });

  it('never underflows the counter after a stray completion', () => {
    expect(advanceRemotePrivacyPurge(initial, 'complete')).toEqual(initial);
  });
});


describe('privacy data access gate', () => {
  it('allows access only after every remote cleanup completed successfully', () => {
    expect(canAccessLocalPrivacy({ pending: 0, failed: false }, false)).toBe(true);
    expect(canAccessLocalPrivacy({ pending: 1, failed: false }, false)).toBe(false);
    expect(canAccessLocalPrivacy({ pending: 2, failed: false }, false)).toBe(false);
    expect(canAccessLocalPrivacy({ pending: 0, failed: true }, false)).toBe(false);
    expect(canAccessLocalPrivacy({ pending: 0, failed: false }, true)).toBe(false);
  });
});
