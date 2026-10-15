import { describe, expect, it } from 'vitest';
import { advanceRemotePrivacyPurge } from './privacy-purge-state';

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
