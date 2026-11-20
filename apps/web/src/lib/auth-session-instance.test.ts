import { describe, expect, it } from 'vitest';
import { authSessionInstanceKey } from './auth-session-instance';

describe('private form instance identity', () => {
  it('uses a stable opaque label for the same Auth object', () => {
    const session = { user: { id: 'synthetic-user' }, access_token: 'do-not-disclose-123' };
    const key = authSessionInstanceKey(session);
    expect(authSessionInstanceKey(session)).toBe(key);
    expect(key).not.toContain(session.access_token);
    expect(key).not.toContain(session.user.id);
  });

  it('remounts on any distinct Auth session, even for the same user', () => {
    const a = { user: { id: 'synthetic-user' }, access_token: 'first' };
    const b = { user: { id: 'synthetic-user' }, access_token: 'second' };
    expect(authSessionInstanceKey(a)).not.toBe(authSessionInstanceKey(b));
    expect(authSessionInstanceKey(null)).toBe('no-session');
    expect(authSessionInstanceKey(undefined)).toBe('no-session');
  });

  it('never publishes a credential into a React key', () => {
    const session = { access_token: 'synthetic-very-secret-token' };
    expect(authSessionInstanceKey(session)).not.toContain('secret');
  });
});
