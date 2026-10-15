/** Same-tab signal only. Carries no account IDs, notes or payloads. */
export const LOCAL_QUEUE_CHANGED_EVENT = 'myrte:offline-queue-changed';

export function notifyLocalQueueChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(LOCAL_QUEUE_CHANGED_EVENT));
  }
}
