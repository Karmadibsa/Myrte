import { describe, expect, it } from 'vitest';
import { currentOnboardingGateState } from './onboarding-gate-state';

describe('onboarding route authorization state', () => {
  it('does not reuse completed onboarding from the previous account', () => {
    const prior = { userId: 'account-a', phase: 'complete' as const, error: null };
    expect(currentOnboardingGateState(prior, 'account-a')).toBe(prior);
    expect(currentOnboardingGateState(prior, 'account-b')).toEqual({
      userId: 'account-b',
      phase: 'loading',
      error: null,
    });
  });

  it('does not mistake account A pending onboarding for B onboarding', () => {
    const prior = { userId: 'account-a', phase: 'pending' as const, error: null };
    expect(currentOnboardingGateState(prior, 'account-b').phase).toBe('loading');
  });

  it('never reveals a previous account gate error during a switch', () => {
    const prior = { userId: 'account-a', phase: 'error' as const, error: 'Private error' };
    expect(currentOnboardingGateState(prior, null)).toEqual({
      userId: null,
      phase: 'loading',
      error: null,
    });
    expect(currentOnboardingGateState(prior, 'account-b').error).toBeNull();
  });
});
