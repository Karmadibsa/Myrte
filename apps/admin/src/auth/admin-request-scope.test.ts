import { describe, expect, it } from 'vitest';
import { isCurrentAdminRequestScope, mayConsumeSensitiveAdminResult } from './admin-request-scope';

const scope = { userId: 'synthetic-researcher', accessToken: 'synthetic-jwt' };
const matching = { user: { id: 'synthetic-researcher' }, access_token: 'synthetic-jwt' };

describe('sensitive administrator response ownership', () => {
  it('accepts the exact active user and token', () => {
    expect(isCurrentAdminRequestScope(scope, matching)).toBe(true);
    expect(mayConsumeSensitiveAdminResult(scope, matching, matching, true)).toBe(true);
  });

  it('refuses a logout, account replacement or token refresh while a response is in flight', () => {
    expect(isCurrentAdminRequestScope(scope, null)).toBe(false);
    expect(mayConsumeSensitiveAdminResult(scope, matching, null, true)).toBe(false);
    expect(
      mayConsumeSensitiveAdminResult(scope, { ...matching, user: { id: 'other' } }, matching, true),
    ).toBe(false);
    expect(
      mayConsumeSensitiveAdminResult(
        scope,
        matching,
        { ...matching, access_token: 'rotated' },
        true,
      ),
    ).toBe(false);
    expect(mayConsumeSensitiveAdminResult(scope, matching, matching, false)).toBe(false);
  });

  it('never treats missing or partial credentials as a valid admin request', () => {
    expect(isCurrentAdminRequestScope({ ...scope, accessToken: '' }, matching)).toBe(false);
    expect(isCurrentAdminRequestScope({ ...scope, userId: '' }, matching)).toBe(false);
    expect(isCurrentAdminRequestScope(scope, { user: { id: scope.userId } })).toBe(false);
    expect(isCurrentAdminRequestScope(scope, { access_token: scope.accessToken })).toBe(false);
  });
});
