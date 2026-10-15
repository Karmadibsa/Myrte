import { clearExpiredLocalData, currentLocalPrivacyEpoch, localDb } from './drafts';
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
  if (generation !== currentLocalPrivacyEpoch()) {
    throw new Error('local_data_risk_session_changed');
  }
  return { draftCount, ...summarizeLocalQueueRisk(rows) };
}
