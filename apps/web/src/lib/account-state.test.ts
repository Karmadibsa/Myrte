import { describe, expect, it } from 'vitest';
import { visibleAccountState } from './account-state';

describe('private account-scoped view state', () => {
  const fromA = {
    userId: 'account-a',
    rows: [{ id: 'private-synthetic-session', note: 'private synthetic detail' }],
    error: null,
    loading: false,
  };
  it('keeps its own data and hides it immediately from another account', () => {
    expect(visibleAccountState(fromA, 'account-a', { ...fromA, rows: null })).toBe(fromA);
    const forB = visibleAccountState(fromA, 'account-b', {
      userId: 'account-b',
      rows: null,
      error: null,
      loading: true,
    });
    expect(forB.rows).toBeNull();
    expect(forB.userId).toBe('account-b');
    expect(JSON.stringify(forB)).not.toContain('private synthetic detail');
  });
  it('does not expose previous account data after logout', () => {
    expect(
      visibleAccountState(fromA, null, {
        userId: null,
        rows: null,
        error: null,
        loading: true,
      }).rows,
    ).toBeNull();
  });
  it('hides an old error as well as the private payload', () => {
    const errorA = { userId: 'account-a', rows: null, error: 'private error', loading: false };
    const b = visibleAccountState(errorA, 'account-b', {
      userId: 'account-b',
      rows: null,
      error: null,
      loading: true,
    });
    expect(b.error).toBeNull();
    expect(b.loading).toBe(true);
  });
});
