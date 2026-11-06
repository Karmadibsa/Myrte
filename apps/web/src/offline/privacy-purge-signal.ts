/**
 * Cross-tab privacy cleanup signal.
 *
 * Publish the same privacy-safe event through BOTH browser mechanisms.
 * A tab may have BroadcastChannel enabled while its peer has it disabled,
 * and the sender cannot discover which mechanism the peer supports.
 *
 * NEVER include user IDs, credentials, draft contents or queue payloads.
 */
export const LOCAL_PRIVACY_PURGE_STORAGE_KEY = 'myrte:local-purge-pulse-v1';

type ChannelSender = { postMessage(message: string): void };
type StorageSender = { setItem(key: string, value: string): void };

export function isRemotePrivacyPurgePulse(event: Pick<StorageEvent, 'key' | 'newValue'>): boolean {
  // Ignore removal, site-data clearing and unrelated storage writes.
  return (
    event.key === LOCAL_PRIVACY_PURGE_STORAGE_KEY &&
    typeof event.newValue === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(event.newValue)
  );
}

export type PrivacyPurgeAnnouncement = 'both' | 'channel' | 'storage' | 'unavailable';

/**
 * Send via both transports, independently. The recipient coalesces a pair of
 * notifications into one active purge; the original 'purge' channel signal
 * remains compatible with earlier Myrte tabs.
 *
 * A transport failure must never interrupt the local cleanup itself.
 */
export function announcePrivacyPurge(
  channel: ChannelSender | null,
  storage: StorageSender | null,
  createPulse: () => string,
): PrivacyPurgeAnnouncement {
  let viaChannel = false;
  let viaStorage = false;

  if (channel) {
    try {
      channel.postMessage('purge');
      viaChannel = true;
    } catch {
      // StorageEvent may still reach tabs whose channel was closed.
    }
  }

  if (storage) {
    try {
      const pulse = createPulse();
      if (
        isRemotePrivacyPurgePulse({
          key: LOCAL_PRIVACY_PURGE_STORAGE_KEY,
          newValue: pulse,
        })
      ) {
        storage.setItem(LOCAL_PRIVACY_PURGE_STORAGE_KEY, pulse);
        viaStorage = true;
      }
    } catch {
      // A blocked localStorage cannot prevent either channel or local cleanup.
    }
  }

  if (viaChannel && viaStorage) return 'both';
  if (viaChannel) return 'channel';
  if (viaStorage) return 'storage';
  return 'unavailable';
}
