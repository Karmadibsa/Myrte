import { describe, expect, it } from 'vitest';
import {
  isCurrentMfaPageScope,
  nextMfaPageScope,
  type MfaPageScope,
} from './mfa-page-scope';

const sessionA = { synthetic: 'first' };
const sessionB = { synthetic: 'second' };
const first: MfaPageScope = {
  userId: 'test-user', authSession: sessionA, revision: 3,
};

describe('MFA screen never shows another session\'s QR or secret', () => {
  it('displays a TOTP enrollment only inside the original session scope', () => {
    expect(isCurrentMfaPageScope(first, 'test-user', sessionA)).toBe(true);
    expect(isCurrentMfaPageScope(first, 'another-user', sessionA)).toBe(false);
    expect(isCurrentMfaPageScope(first, 'test-user', sessionB)).toBe(false);
    expect(isCurrentMfaPageScope(first, null, sessionA)).toBe(false);
    expect(isCurrentMfaPageScope(first, 'test-user', null)).toBe(false);
  });

  it('restarts the enrollment component on same-user session replacement', () => {
    const newScope = nextMfaPageScope(first, 'test-user', sessionB);
    expect(newScope.revision).toBe(4);
    expect(newScope.authSession).toBe(sessionB);
    expect(isCurrentMfaPageScope(newScope, 'test-user', sessionB)).toBe(true);
  });

  it('restarts the enrollment component after logout and another account', () => {
    const signedOut = nextMfaPageScope(first, null, null);
    const second = nextMfaPageScope(signedOut, 'another-user', sessionB);
    expect(signedOut.revision).toBe(4);
    expect(second.revision).toBe(5);
    expect(isCurrentMfaPageScope(second, 'another-user', sessionB)).toBe(true);
  });

  it('does not remount on an unchanged render', () => {
    expect(nextMfaPageScope(first, 'test-user', sessionA)).toBe(first);
  });
});
