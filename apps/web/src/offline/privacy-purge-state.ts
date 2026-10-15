/**
 * Non-sensitive cross-tab purge lifecycle. Overlapping signals are counted,
 * and an IndexedDB deletion failure remains latched until site data is reset.
 */
export type RemotePrivacyPurgePhase = 'start' | 'complete' | 'failed';
export type RemotePrivacyPurgeState = Readonly<{ pending: number; failed: boolean }>;

export function advanceRemotePrivacyPurge(
  current: RemotePrivacyPurgeState,
  phase: RemotePrivacyPurgePhase,
): RemotePrivacyPurgeState {
  if (phase === 'start') return { ...current, pending: current.pending + 1 };
  return {
    pending: Math.max(0, current.pending - 1),
    failed: current.failed || phase === 'failed',
  };
}
