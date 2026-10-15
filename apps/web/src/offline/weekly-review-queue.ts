import { currentLocalPrivacyEpoch, localDb, type OfflineMutation, type OfflineMutationStatus } from './drafts';

/**
 * An unsettled review blocks a second submit for the same account and week.
 * No content of the private review is returned to the form.
 */
export function pendingWeeklyReviewStatus(
  entries: Pick<OfflineMutation, 'kind' | 'userId' | 'payload' | 'status' | 'updatedAt'>[],
  userId: string,
  weekStart: string,
): OfflineMutationStatus | null {
  const matching = entries.filter((item) => {
    if (item.kind !== 'submit_weekly_review' || item.userId !== userId
      || !item.payload || typeof item.payload !== 'object' || Array.isArray(item.payload)) {
      return false;
    }
    return (item.payload as { weekStart?: unknown }).weekStart === weekStart;
  }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return matching[0]?.status ?? null;
}

export async function getUnsettledWeeklyReviewStatus(
  userId: string,
  weekStart: string,
): Promise<OfflineMutationStatus | null> {
  if (!userId || !/^\d{4}-\d{2}-\d{2}$/.test(weekStart)) {
    throw new Error('weekly_review_queue_invalid_identity');
  }
  const epoch = currentLocalPrivacyEpoch();
  const rows = await localDb.mutations.where('userId').equals(userId).toArray();
  if (epoch !== currentLocalPrivacyEpoch()) throw new Error('weekly_review_queue_privacy_changed');
  return pendingWeeklyReviewStatus(rows, userId, weekStart);
}
