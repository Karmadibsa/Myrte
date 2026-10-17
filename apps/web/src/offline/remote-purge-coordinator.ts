import type { RemotePrivacyPurgePhase } from './privacy-purge-state';

/**
 * One same-origin sign-out can arrive through both BroadcastChannel and
 * StorageEvent. Deduplicate while cleanup is in flight, without suppressing
 * subsequent independent sign-outs. This module handles no private payload.
 */
export function createRemotePurgeCoordinator(
  cleanup: () => Promise<unknown>,
  notify: (phase: RemotePrivacyPurgePhase) => void,
): () => boolean {
  let inFlight = false;

  return () => {
    if (inFlight) return false;
    inFlight = true;
    notify('start');

    // The existing cleanup starts synchronously and invalidates the privacy
    // epoch before its first IndexedDB await. Avoid postponing that step.
    let task: Promise<unknown>;
    try {
      task = cleanup();
    } catch {
      try {
        notify('failed');
        inFlight = false;
      } catch {
        // Fail closed if publishing the failure also fails.
      }
      return true;
    }

    // Notification errors must not create unhandled Promise rejections.
    // If notifying fails, keep the gate locked: unlocking without a
    // successfully published terminal phase could expose local data.
    const finish = (phase: RemotePrivacyPurgePhase) => {
      try {
        notify(phase);
      } catch {
        return;
      }
      inFlight = false;
    };
    void task.then(
      () => finish('complete'),
      () => finish('failed'),
    );
    return true;
  };
}
