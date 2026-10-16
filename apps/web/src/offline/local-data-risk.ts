import { clearExpiredLocalData, currentLocalPrivacyEpoch, isLocalPrivacyAvailable, localDb, type LocalDraft, type OfflineMutation } from './drafts';
import { OFFLINE_EXPIRY_WARNING_MS, summarizeLocalQueueRisk, type LocalQueueRisk } from './queue-risk';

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
  expiringDraftCount: number;
};

// Keep this equal to the deletion threshold in drafts.ts.
// This is only a warning, not a change to the seven-day retention policy.
export const LOCAL_DRAFT_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

/** Warning-only draft summary: never include payloads, IDs or user text. */
export function countExpiringPersonalDrafts(
  drafts: Pick<LocalDraft, 'userId' | 'kind' | 'updatedAt'>[],
  userId: string,
  now = new Date(),
): number {
  const current = now.getTime();
  return drafts.filter((draft) => {
    if (draft.userId !== userId || draft.kind === 'activity_catalog') return false;
    const updated = Date.parse(draft.updatedAt);
    if (!Number.isFinite(updated)) return false;
    const expiry = updated + LOCAL_DRAFT_RETENTION_MS;
    return expiry > current && expiry <= current + OFFLINE_EXPIRY_WARNING_MS;
  }).length;
}

export function summarizeLocalQueueSnapshot(
  rows: OfflineMutation[],
  userId: string,
  now = new Date(),
  drafts: Pick<LocalDraft, 'userId' | 'kind' | 'updatedAt'>[] = [],
): LocalQueueSnapshot {
  // A future caller must not accidentally leak another account's operations.
  const owned = rows.filter((row) => row.userId === userId);
  return {
    ...summarizeLocalQueueRisk(owned, now),
    attention: owned.filter((row) => row.status === 'failed' || row.status === 'conflict'),
    expiringDraftCount: countExpiringPersonalDrafts(drafts, userId, now),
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
  const [rows, drafts] = await localDb.transaction(
    'r', localDb.mutations, localDb.drafts,
    async () => Promise.all([
      localDb.mutations.where('userId').equals(userId).toArray(),
      localDb.drafts.where('userId').equals(userId).toArray(),
    ]),
  );
  if (generation !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) {
    throw new Error('local_queue_snapshot_session_changed');
  }
  return summarizeLocalQueueSnapshot(rows, userId, new Date(), drafts);
}
