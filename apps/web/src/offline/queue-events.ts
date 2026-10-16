import { isLocalQueueStoragePulse, publishQueueChange } from './queue-signal';

/**
 * Privacy-safe queue invalidation. Only a fixed signal or opaque random
 * UUID crosses tabs; never include account IDs, notes, payloads, credentials,
 * request IDs or replay claim tokens.
 */
export const LOCAL_QUEUE_CHANGED_EVENT = 'myrte:offline-queue-changed';
const QUEUE_CHANNEL = 'myrte-offline-queue-v1';
const SIGNAL = 'changed';

function emitSameTab() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(LOCAL_QUEUE_CHANGED_EVENT));
  }
}

const queueChannel = (() => {
  if (typeof window === 'undefined' || typeof window.BroadcastChannel !== 'function') return null;
  try {
    return new BroadcastChannel(QUEUE_CHANNEL);
  } catch {
    // Focus refresh still works if channels are disabled.
    return null;
  }
})();

if (queueChannel) {
  queueChannel.onmessage = (event: MessageEvent<unknown>) => {
    if (event.data === SIGNAL) emitSameTab();
    // Never relay a received message; doing so would create an echo storm.
  };
}

// Independently listen for a storage pulse. An originating tab can support
// BroadcastChannel while a different tab on the same origin does not.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    try {
      if (event.storageArea === window.localStorage && isLocalQueueStoragePulse(event)) {
        emitSameTab();
      }
    } catch {
      // Restricted storage access is not a reason to expose local payloads.
      // BroadcastChannel and focus refresh may still notify the view.
    }
  });
}

export function notifyLocalQueueChanged() {
  // Same-tab updates must remain immediate even when cross-tab transports fail.
  emitSameTab();
  let storage: Storage | null = null;
  if (typeof window !== 'undefined') {
    try {
      storage = window.localStorage;
    } catch {
      // Best-effort cross-tab notification only.
    }
  }
  publishQueueChange(queueChannel, storage, () => crypto.randomUUID());
}
