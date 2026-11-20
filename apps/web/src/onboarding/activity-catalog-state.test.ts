import { describe, expect, it } from 'vitest';
import { currentOnboardingActivityCatalog } from './activity-catalog-state';

describe('onboarding custom activity catalog privacy', () => {
  const a = {
    userId: 'account-a',
    status: 'ready' as const,
    activities: [{ id: 'synthetic-private-id', label: 'Private custom activity' }],
    error: null,
  };

  it('shows owned activity labels only while that account is active', () => {
    expect(currentOnboardingActivityCatalog(a, 'account-a')).toBe(a);
    expect(currentOnboardingActivityCatalog(a, 'account-b')).toEqual({
      userId: 'account-b',
      status: 'loading',
      activities: [],
      error: null,
    });
    expect(currentOnboardingActivityCatalog(a, null).activities).toEqual([]);
  });

  it('does not leak stale errors or custom activities on login switch', () => {
    const failed = { ...a, status: 'error' as const, error: 'Synthetic private error' };
    const next = currentOnboardingActivityCatalog(failed, 'account-b');
    expect(next.error).toBeNull();
    expect(next.activities).toEqual([]);
  });
});
