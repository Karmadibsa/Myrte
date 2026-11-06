import { describe, expect, it } from 'vitest';
import { normalizeFriendInviteToken } from './friend-invite';

describe('private invitation token hygiene', () => {
  const valid = 'a'.repeat(64);

  it('accepts only a generated-format token and trims surrounding whitespace', () => {
    expect(normalizeFriendInviteToken(valid)).toBe(valid);
    expect(normalizeFriendInviteToken(' ' + valid + '\n')).toBe(valid);
  });

  it('rejects malformed, oversized, uppercase and null input', () => {
    for (const invalid of [
      undefined,
      null,
      {},
      '',
      'a'.repeat(32),
      'a'.repeat(63),
      'a'.repeat(65),
      'A'.repeat(64),
      'g'.repeat(64),
      'https://myrte.example.test/cercle#invite=' + valid,
      'a'.repeat(100000),
    ]) {
      expect(normalizeFriendInviteToken(invalid)).toBeNull();
    }
  });
});
