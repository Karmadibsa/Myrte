import { currentLocalPrivacyEpoch, localDb, type OfflineMutation, type OfflineMutationStatus } from './drafts';
import { canReplacePendingWeeklyReview } from './mutations';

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

/**
 * One genuinely offline, never-dispatched review may be revised *in its
 * existing queue row*. A review with a lost response, or multiple legacy
 * rows for the week, must not be replaced by an unrelated request UUID.
 */
export type WeeklyReviewQueueState = {
  status: OfflineMutationStatus;
  canReviseBeforeFirstDispatch: boolean;
};

export function pendingWeeklyReviewState(
  entries: OfflineMutation[],
  userId: string,
  weekStart: string,
): WeeklyReviewQueueState | null {
  const matches = entries.filter((item) =>
    item.kind === 'submit_weekly_review'
    && item.userId === userId
    && item.payload !== null
    && typeof item.payload === 'object'
    && !Array.isArray(item.payload)
    && (item.payload as { weekStart?: unknown }).weekStart === weekStart,
  ).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  if (matches.length === 0) return null;
  return {
    status: matches[0].status,
    canReviseBeforeFirstDispatch: matches.length === 1
      && canReplacePendingWeeklyReview(matches[0], 'offline'),
  };
}

export async function getWeeklyReviewQueueState(
  userId: string,
  weekStart: string,
): Promise<WeeklyReviewQueueState | null> {
  if (!userId || !/^\d{4}-\d{2}-\d{2}$/.test(weekStart)) {
    throw new Error('weekly_review_queue_invalid_identity');
  }
  const epoch = currentLocalPrivacyEpoch();
  const rows = await localDb.mutations.where('userId').equals(userId).toArray();
  if (epoch !== currentLocalPrivacyEpoch()) throw new Error('weekly_review_queue_privacy_changed');
  return pendingWeeklyReviewState(rows, userId, weekStart);
}
