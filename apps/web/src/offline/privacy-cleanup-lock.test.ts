import { describe, expect, it } from 'vitest';
import {
  isPrivacyCleanupLocked,
  persistPrivacyCleanupLock,
  PRIVACY_CLEANUP_LOCK_KEY,
} from './privacy-cleanup-lock';

describe('durable fail-closed privacy cleanup lock', () => {
  it('persists the fixed sentinel for a reload without storing user data', () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value);
      },
    };
    expect(isPrivacyCleanupLocked(storage)).toBe(false);
    persistPrivacyCleanupLock(storage);
    expect(isPrivacyCleanupLocked(storage)).toBe(true);
    expect(Array.from(data.entries())).toEqual([[PRIVACY_CLEANUP_LOCK_KEY, '1']]);
  });

  it('degrades safely in the current page when storage throws or is absent', () => {
    const inaccessible = {
      getItem: (_key: string): string | null => {
        throw new Error('blocked');
      },
      setItem: (_key: string, _value: string) => {
        throw new Error('blocked');
      },
    };
    expect(() => persistPrivacyCleanupLock(inaccessible)).not.toThrow();
    expect(() => isPrivacyCleanupLocked(inaccessible)).not.toThrow();
    expect(isPrivacyCleanupLocked(null)).toBe(false);
  });
});
