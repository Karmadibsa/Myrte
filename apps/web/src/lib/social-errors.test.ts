import { describe, expect, it } from 'vitest';
import { socialErrorMessage } from './social-errors';

describe('privacy-safe social errors', () => {
  it('returns the same neutral response for a missing profile and a blocked relation', () => {
    const missing = socialErrorMessage({ message: 'profile_not_found' });
    const blocked = socialErrorMessage({ message: 'relationship_blocked' });
    expect(missing).toBe(blocked);
    expect(missing.toLowerCase()).not.toContain('bloqu');
  });

  it('does not disclose invitation tokens or SQL details', () => {
    const secret = 'SYNTHETIC-SECRET-123';
    const invite = socialErrorMessage({ message: 'invalid_invite ' + secret });
    expect(invite).not.toContain(secret);
    const unknown = socialErrorMessage({ message: 'Postgres select failed, token=' + secret });
    expect(unknown).not.toContain(secret);
    expect(unknown).not.toContain('Postgres');
  });

  it('keeps a safe retry path when there is a connectivity failure', () => {
    expect(socialErrorMessage(new Error('Failed to fetch')))
      .toContain('connexion');
  });
});
