import { describe, expect, it } from 'vitest';
import { currentHomeLoadState } from './load-state';

describe('account-scoped home loading state', () => {
  const previous = {
    userId: 'account-a',
    data: { plannedNext: ['PRIVATE-SYNTHETIC-SESSION'] },
    error: null,
    loading: false,
  };

  it('displays the summary only to the account that requested it', () => {
    expect(currentHomeLoadState(previous, 'account-a')).toEqual(previous);
    const next = currentHomeLoadState(previous, 'account-b');
    expect(next).toEqual({ userId: 'account-b', data: null, error: null, loading: true });
    expect(JSON.stringify(next)).not.toContain('PRIVATE-SYNTHETIC-SESSION');
  });

  it('does not display stale information after sign-out or during login', () => {
    expect(currentHomeLoadState(previous, null)).toEqual({
      userId: null,
      data: null,
      error: null,
      loading: true,
    });
  });

  it('also drops an error message and cannot restore another account from it', () => {
    const failed = { userId: 'account-a', data: null, error: 'Synthetic error', loading: false };
    expect(currentHomeLoadState(failed, 'account-b').error).toBeNull();
    expect(currentHomeLoadState(failed, 'account-b').loading).toBe(true);
  });
});
