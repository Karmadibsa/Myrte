/**
 * Notification transport for changes to the local offline queue.
 * Only an opaque pulse is published: never serialize a payload, user ID,
 * request ID, note, account token, error or action revision.
 */
export const LOCAL_QUEUE_STORAGE_KEY = 'myrte:offline-queue-pulse-v1';

export function isLocalQueueStoragePulse(
  event: Pick<StorageEvent, 'key' | 'newValue'>,
): boolean {
  return event.key === LOCAL_QUEUE_STORAGE_KEY
    && typeof event.newValue === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      event.newValue,
    );
}

export type QueueNotificationTransport = 'both' | 'channel' | 'storage' | 'unavailable';

/**
 * Always try both transports. Otherwise a sender that supports BroadcastChannel
 * cannot reach another tab that only supports StorageEvent.
 *
 * Neither failure may turn an already committed IndexedDB write into an error.
 * The caller still dispatches its same-tab notification independently.
 */
export function publishQueueChange(
  channel: Pick<BroadcastChannel, 'postMessage'> | null,
  storage: Pick<Storage, 'setItem'> | null,
  createPulse: () => string,
): QueueNotificationTransport {
  let broadcast = false;
  let stored = false;

  try {
    if (channel) {
      channel.postMessage('changed');
      broadcast = true;
    }
  } catch {
    // StorageEvent may still reach another tab.
  }

  try {
    if (storage) {
      const pulse = createPulse();
      if (isLocalQueueStoragePulse({ key: LOCAL_QUEUE_STORAGE_KEY, newValue: pulse })) {
        storage.setItem(LOCAL_QUEUE_STORAGE_KEY, pulse);
        stored = true;
      }
    }
  } catch {
    // Private browsing or blocked localStorage must not fail a local write.
  }

  if (broadcast && stored) return 'both';
  if (broadcast) return 'channel';
  if (stored) return 'storage';
  return 'unavailable';
}
