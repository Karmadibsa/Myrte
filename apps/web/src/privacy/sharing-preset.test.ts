import { describe, expect, it } from 'vitest';
import {
  requireSharingPresets,
  resolvedSharingPermission,
  type SharingPreset,
} from './sharing-preset';

const key = 'completed_activity';
const friend = (allowed: boolean): SharingPreset => ({
  audience: 'friend',
  permission_key: key,
  allowed,
});
const close = (allowed: boolean): SharingPreset => ({
  audience: 'close_friend',
  permission_key: key,
  allowed,
});

describe('sharing permission resolution', () => {
  it('keeps missing settings private by default', () => {
    expect(resolvedSharingPermission([], 'friend', key)).toBe(false);
    expect(resolvedSharingPermission([], 'close_friend', key)).toBe(false);
  });
  it('inherits a friend setting only when no close-friend override exists', () => {
    expect(resolvedSharingPermission([friend(true)], 'close_friend', key)).toBe(true);
    expect(resolvedSharingPermission([friend(false)], 'close_friend', key)).toBe(false);
  });
  it('preserves an explicit restriction for close friends even when friends are allowed', () => {
    expect(resolvedSharingPermission([friend(true), close(false)], 'friend', key)).toBe(true);
    expect(resolvedSharingPermission([friend(true), close(false)], 'close_friend', key)).toBe(
      false,
    );
  });
  it('allows an explicit close-friend grant even when the friend default denies', () => {
    expect(resolvedSharingPermission([friend(false), close(true)], 'close_friend', key)).toBe(true);
    expect(resolvedSharingPermission([friend(false), close(true)], 'friend', key)).toBe(false);
  });
});

describe('server sharing preset envelope', () => {
  it('accepts a genuinely empty list without treating null as empty', () => {
    expect(requireSharingPresets([])).toEqual([]);
    for (const invalid of [null, undefined, {}, '', { rows: [] }]) {
      expect(() => requireSharingPresets(invalid)).toThrow('sharing_presets_unconfirmed');
    }
  });

  it('accepts explicit friend and close-friend exceptions', () => {
    expect(requireSharingPresets([friend(true), close(false)])).toEqual([
      friend(true),
      close(false),
    ]);
  });

  it('does not trust duplicate, unknown or nonboolean permission rows', () => {
    for (const invalid of [
      [friend(true), friend(false)],
      [{ ...friend(true), audience: 'public' }],
      [{ ...friend(true), permission_key: 'why_text' }],
      [{ ...friend(true), allowed: null }],
      [null],
      [{}],
    ]) {
      expect(() => requireSharingPresets(invalid)).toThrow('sharing_presets_unconfirmed');
    }
  });
});
