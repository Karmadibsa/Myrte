/**
 * Privacy-safe queue invalidation. Only a fixed signal crosses tabs; never
 * include account IDs, notes, payloads, credentials or replay claim tokens.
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
    // Same-tab updates and focus refresh still work if channels are disabled.
    return null;
  }
})();

if (queueChannel) {
  queueChannel.onmessage = (event: MessageEvent<unknown>) => {
    if (event.data === SIGNAL) emitSameTab();
    // Never relay a received message; doing so would create an echo storm.
  };
}

export function notifyLocalQueueChanged() {
  emitSameTab();
  try {
    queueChannel?.postMessage(SIGNAL);
  } catch {
    // A closed channel must never make a successful IndexedDB write fail.
  }
}
