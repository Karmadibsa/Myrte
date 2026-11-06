import { describe, expect, it } from 'vitest';
import { visibleSessionView } from '../lib/session-scoped-view';

const userId = 'synthetic-account-A';
const firstSession = { user: { id: userId }, access_token: 'synthetic-token-1' };
const rotatedSession = { user: { id: userId }, access_token: 'synthetic-token-2' };

const original = {
  userId,
  authSession: firstSession,
  pending: 1,
  attention: [{ id: 'synthetic-operation', status: 'failed', canRetry: false }],
  expiringSoon: 1,
  expiringDraftCount: 0,
};
const fallback = {
  userId,
  authSession: rotatedSession,
  pending: 0,
  attention: [] as typeof original.attention,
  expiringSoon: 0,
  expiringDraftCount: 0,
};

describe('offline synchronization status presentation', () => {
  it('only shows actions collected under the exact Auth session', () => {
    expect(visibleSessionView(original, userId, firstSession, fallback)).toEqual(original);
    expect(visibleSessionView(original, userId, rotatedSession, fallback)).toEqual(fallback);
  });

  it('hides private operation labels on a new account or on logout', () => {
    const accountB = { ...rotatedSession, user: { id: 'synthetic-account-B' } };
    const emptyB = { ...fallback, userId: 'synthetic-account-B', authSession: accountB };
    expect(visibleSessionView(original, 'synthetic-account-B', accountB, emptyB).attention).toEqual(
      [],
    );
    expect(
      visibleSessionView(original, null, null, {
        ...fallback,
        userId: null,
        authSession: null,
      }).attention,
    ).toEqual([]);
  });

  it('does not display old action buttons while the new queue is loading', () => {
    const now = visibleSessionView(original, userId, rotatedSession, fallback);
    expect(now.pending).toBe(0);
    expect(now.attention).toEqual([]);
    expect(JSON.stringify(now)).not.toContain('synthetic-operation');
  });
});
