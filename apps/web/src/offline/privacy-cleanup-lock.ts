/**
 * A deletion failure must remain visible across reloads and across tabs.
 * Store only a fixed, non-sensitive sentinel; site-data deletion removes it.
 */
export const PRIVACY_CLEANUP_LOCK_KEY = 'myrte:privacy-cleanup-required-v1';

type PrivacyLockStorage = Pick<Storage, 'getItem' | 'setItem'>;

function browserStorage(): PrivacyLockStorage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function isPrivacyCleanupLocked(
  storage: PrivacyLockStorage | null = browserStorage(),
): boolean {
  try {
    return storage?.getItem(PRIVACY_CLEANUP_LOCK_KEY) === '1';
  } catch {
    return false;
  }
}

/** Best effort persistence. Even if Storage is unavailable, AuthProvider
 * still blocks access in the current mounted page. */
export function persistPrivacyCleanupLock(
  storage: PrivacyLockStorage | null = browserStorage(),
): void {
  try {
    storage?.setItem(PRIVACY_CLEANUP_LOCK_KEY, '1');
  } catch {
    /* Never throw private storage exception text. */
  }
}
