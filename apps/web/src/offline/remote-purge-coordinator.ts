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
      inFlight = false;
      notify('failed');
      return true;
    }

    void task.then(
      () => {
        inFlight = false;
        notify('complete');
      },
      () => {
        inFlight = false;
        notify('failed');
      },
    );
    return true;
  };
}
