import {
  createPlannedSessionSchema,
  createSpontaneousSessionSchema,
  recordSessionResultSchema,
  submitWeeklyReviewInputSchema,
} from '@myrte/domain';
import type { OfflineMutation } from './drafts';

/**
 * IndexedDB rows are untrusted persisted data, even when their TS type
 * originated from an earlier release of this application.
 *
 * Before marking a queued request as possibly dispatched, validate its
 * entire original payload, its kind and the canonical queue identity. Do not
 * generate replacement request UUIDs here: that could duplicate a committed
 * request after a previous response was lost.
 */
export function isDispatchableQueuedMutation(
  row: Pick<
    OfflineMutation,
    | 'id'
    | 'userId'
    | 'kind'
    | 'payload'
    | 'status'
    | 'dispatchAttempted'
    | 'uncertainServerOutcome'
    | 'attemptCount'
    | 'lastError'
    | 'claimToken'
  >,
): boolean {
  // A legacy row with one missing flag is NOT evidence of never having
  // reached the server. A pending row with an old claim/error/history is
  // similarly ambiguous and must be retained for explicit recovery.
  if (
    !row.id ||
    !row.userId ||
    row.status !== 'pending' ||
    row.dispatchAttempted !== false ||
    row.uncertainServerOutcome !== false ||
    row.attemptCount !== 0 ||
    row.lastError !== undefined ||
    row.claimToken !== undefined
  )
    return false;

  switch (row.kind) {
    case 'create_planned_session': {
      const parsed = createPlannedSessionSchema.safeParse(row.payload);
      return (
        parsed.success &&
        Boolean(parsed.data.clientRequestId) &&
        row.id === `create_planned_session:${parsed.data.clientRequestId}`
      );
    }
    case 'create_spontaneous_session': {
      const parsed = createSpontaneousSessionSchema.safeParse(row.payload);
      return (
        parsed.success && row.id === `create_spontaneous_session:${parsed.data.clientRequestId}`
      );
    }
    case 'record_session_result': {
      const parsed = recordSessionResultSchema.safeParse(row.payload);
      return parsed.success && row.id === `record_session_result:${parsed.data.clientRequestId}`;
    }
    case 'submit_weekly_review': {
      const parsed = submitWeeklyReviewInputSchema.safeParse(row.payload);
      // Historic week-only IDs remain readable after upgrades. The owner
      // guard on the row is mandatory; new entries use the owner-scoped ID.
      return (
        parsed.success &&
        (row.id === `submit_weekly_review:${row.userId}:${parsed.data.weekStart}` ||
          row.id === `submit_weekly_review:${parsed.data.weekStart}`)
      );
    }
    default:
      return false;
  }
}

/**
 * Quarantine only; never overwrite payload, original UUID, expiry or owner.
 * Preserve uncertainty flags rather than inventing proof of non-dispatch.
 */
export function invalidQueuedMutationUpdate(
  row: Pick<OfflineMutation, 'dispatchAttempted' | 'uncertainServerOutcome'>,
  updatedAt: string,
  actionRevision: string,
) {
  return {
    status: 'failed' as const,
    lastError: 'invalid_offline_payload' as const,
    dispatchAttempted: row.dispatchAttempted,
    uncertainServerOutcome: row.uncertainServerOutcome,
    claimToken: undefined,
    actionRevision,
    updatedAt,
  };
}
