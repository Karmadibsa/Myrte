import { clearExpiredLocalData, currentLocalPrivacyEpoch, isLocalPrivacyAvailable, localDb, type OfflineMutation } from './drafts';
import { summarizeLocalQueueRisk, type LocalQueueRisk } from './queue-risk';

export type LocalDataRisk = LocalQueueRisk & { draftCount: number };

/**
 * The summary is restricted to the active account. No local payload,
 * user identifier or private note is returned to the UI.
 */
export async function getLocalDataRisk(userId: string): Promise<LocalDataRisk> {
  if (!userId) throw new Error('local_data_risk_requires_user');
  const generation = currentLocalPrivacyEpoch();
  await clearExpiredLocalData();

  const [draftCount, rows] = await localDb.transaction(
    'r', localDb.drafts, localDb.mutations,
    async () => Promise.all([
      localDb.drafts.where('userId').equals(userId)
        .filter((item) => item.kind !== 'activity_catalog').count(),
      localDb.mutations.where('userId').equals(userId).toArray(),
    ]),
  );
  if (generation !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) {
    throw new Error('local_data_risk_session_changed');
  }
  return { draftCount, ...summarizeLocalQueueRisk(rows) };
}

/**
 * Render the queue from one IndexedDB read, rather than combining a list of
 * failed operations and risk counters collected in separate async queries.
 * A change between two reads could previously show contradictory statuses.
 */
export type LocalQueueSnapshot = LocalQueueRisk & {
  attention: OfflineMutation[];
};

export function summarizeLocalQueueSnapshot(
  rows: OfflineMutation[],
  userId: string,
  now = new Date(),
): LocalQueueSnapshot {
  // A future caller must not accidentally leak another account's operations.
  const owned = rows.filter((row) => row.userId === userId);
  return {
    ...summarizeLocalQueueRisk(owned, now),
    attention: owned.filter((row) => row.status === 'failed' || row.status === 'conflict'),
  };
}

/**
 * The snapshot is scoped to one account and one completed Dexie read.
 * Cleanup runs once before the read, and a purge invalidates the result.
 * UI refresh-version checks independently discard older completed reads.
 */
export async function getLocalQueueSnapshot(userId: string): Promise<LocalQueueSnapshot> {
  if (!userId) throw new Error('local_queue_snapshot_requires_user');
  const generation = currentLocalPrivacyEpoch();
  await clearExpiredLocalData();
  if (generation !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) {
    throw new Error('local_queue_snapshot_session_changed');
  }
  const rows = await localDb.transaction(
    'r', localDb.mutations,
    () => localDb.mutations.where('userId').equals(userId).toArray(),
  );
  if (generation !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) {
    throw new Error('local_queue_snapshot_session_changed');
  }
  return summarizeLocalQueueSnapshot(rows, userId);
}
