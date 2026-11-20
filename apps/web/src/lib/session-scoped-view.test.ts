import { describe, expect, it } from 'vitest';
import { hasVisibleSessionFlag, visibleSessionView } from './session-scoped-view';
import { isCurrentPrivateSession } from './private-read-state';

const firstSession = { user: { id: 'study-A' }, access_token: 'synthetic-first-token' };
const secondSession = { user: { id: 'study-B' }, access_token: 'synthetic-second-token' };
const original = {
  userId: 'study-A',
  authSession: firstSession,
  participantCode: 'SYNTH-PRIVATE-A',
};
const empty = {
  userId: 'study-B',
  authSession: secondSession,
  participantCode: null,
};

describe('study context is private to the current session', () => {
  it('keeps the active account study context when Auth is unchanged', () => {
    expect(visibleSessionView(original, 'study-A', firstSession, empty)).toEqual(original);
  });
  it('hides a previous participant code immediately after a new account appears', () => {
    const result = visibleSessionView(original, 'study-B', secondSession, empty);
    expect(result).toEqual(empty);
    expect(JSON.stringify(result)).not.toContain('SYNTH-PRIVATE-A');
  });
  it('also hides the old participant code for a new session of the same user', () => {
    const refreshed = { ...firstSession, access_token: 'rotated-token' };
    expect(
      visibleSessionView(original, 'study-A', refreshed, {
        ...empty,
        userId: 'study-A',
        authSession: refreshed,
      }).participantCode,
    ).toBeNull();
    expect(
      visibleSessionView(original, null, null, {
        ...empty,
        userId: null,
        authSession: null,
      }).participantCode,
    ).toBeNull();
  });
  it('never authorizes study withdrawal using a different account or JWT', () => {
    const scope = { ownerId: 'study-A', accessToken: 'synthetic-first-token' };
    expect(isCurrentPrivateSession(scope, firstSession)).toBe(true);
    expect(isCurrentPrivateSession(scope, secondSession)).toBe(false);
    expect(
      isCurrentPrivateSession(scope, {
        ...firstSession,
        access_token: 'rotated-token',
      }),
    ).toBe(false);
    expect(isCurrentPrivateSession(scope, null)).toBe(false);
    expect(isCurrentPrivateSession({ ...scope, accessToken: '' }, firstSession)).toBe(false);
  });
});

describe('queue status flags are scoped to exactly one Auth instance', () => {
  const active = { userId: 'study-A', authSession: firstSession };

  it('shows the active sync spinner or error only for its original session', () => {
    expect(hasVisibleSessionFlag(active, 'study-A', firstSession)).toBe(true);
    expect(hasVisibleSessionFlag(active, 'study-B', firstSession)).toBe(false);
    expect(hasVisibleSessionFlag(active, 'study-A', secondSession)).toBe(false);
  });

  it('hides a same-account stale error on JWT/session replacement before effects run', () => {
    const refreshed = { user: { id: 'study-A' }, access_token: 'new-token' };
    expect(hasVisibleSessionFlag(active, 'study-A', refreshed)).toBe(false);
    expect(hasVisibleSessionFlag(active, 'study-A', null)).toBe(false);
    expect(hasVisibleSessionFlag(null, 'study-A', firstSession)).toBe(false);
    expect(hasVisibleSessionFlag(active, null, firstSession)).toBe(false);
  });
});
