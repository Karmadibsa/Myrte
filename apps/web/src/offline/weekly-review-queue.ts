import type { OfflineMutation, OfflineMutationStatus } from './drafts';
import { readOwnedLocalQueue } from './queue-read';
import { canReplacePendingWeeklyReview } from './mutations';
import { snapshotQueueAction, type QueueActionSnapshot } from './queue-action-guard';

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
  const rows = await readOwnedLocalQueue(userId);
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
  /** The exact queue revision read during the preflight (no private payload). */
  actionSnapshot: QueueActionSnapshot | null;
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
  const [current] = matches;
  if (!current) return null;
  return {
    status: current.status,
    canReviseBeforeFirstDispatch: matches.length === 1
      && canReplacePendingWeeklyReview(current, 'offline'),
    actionSnapshot: matches.length === 1 ? snapshotQueueAction(current) : null,
  };
}

export async function getWeeklyReviewQueueState(
  userId: string,
  weekStart: string,
): Promise<WeeklyReviewQueueState | null> {
  if (!userId || !/^\d{4}-\d{2}-\d{2}$/.test(weekStart)) {
    throw new Error('weekly_review_queue_invalid_identity');
  }
  const rows = await readOwnedLocalQueue(userId);
  return pendingWeeklyReviewState(rows, userId, weekStart);
}
