/**
 * Cross-tab privacy cleanup signal. A fixed BroadcastChannel event is preferred.
 * Some browsers and restricted contexts disable BroadcastChannel while still
 * supporting StorageEvent, so use a fresh opaque localStorage pulse as backup.
 *
 * NEVER include user IDs, credentials, draft contents or queue payloads.
 */
export const LOCAL_PRIVACY_PURGE_STORAGE_KEY = 'myrte:local-purge-pulse-v1';

type ChannelSender = { postMessage(message: string): void };
type StorageSender = { setItem(key: string, value: string): void };

export function isRemotePrivacyPurgePulse(
  event: Pick<StorageEvent, 'key' | 'newValue'>,
): boolean {
  // Ignore removal, site-data clearing and unrelated storage writes.
  return event.key === LOCAL_PRIVACY_PURGE_STORAGE_KEY
    && typeof event.newValue === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(event.newValue);
}

/** A notification is best effort; failure must not prevent the local purge. */
export function announcePrivacyPurge(
  channel: ChannelSender | null,
  storage: StorageSender | null,
  createPulse: () => string,
): 'channel' | 'storage' | 'unavailable' {
  if (channel) {
    try {
      channel.postMessage('purge');
      return 'channel';
    } catch {
      // A disabled/closed channel may still have working localStorage.
    }
  }
  if (storage) {
    try {
      const pulse = createPulse();
      if (!isRemotePrivacyPurgePulse({
        key: LOCAL_PRIVACY_PURGE_STORAGE_KEY,
        newValue: pulse,
      })) return 'unavailable';
      storage.setItem(LOCAL_PRIVACY_PURGE_STORAGE_KEY, pulse);
      return 'storage';
    } catch {
      // Private/blocked storage must not throw sensitive browser details.
    }
  }
  return 'unavailable';
}
