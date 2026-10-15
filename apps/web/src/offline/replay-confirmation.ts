import {
  createPlannedSessionSchema,
  createSpontaneousSessionSchema,
  recordSessionResultSchema,
  submitWeeklyReviewInputSchema,
} from '@myrte/domain';
import type { OfflineMutation } from './drafts';
import { confirmedRpcRow } from '../lib/rpc-confirmation';

/**
 * A successful HTTP transport response is not proof of an accepted write.
 *
 * Keep the original idempotency payload when a response is empty, malformed
 * or refers to another resource. The caller must then put the operation in
 * attention state, never silently remove it from IndexedDB.
 */
export function isConfirmedOfflineReplay(
  item: Pick<OfflineMutation, 'kind' | 'payload'>,
  responseData: unknown,
): boolean {
  const row = confirmedRpcRow(responseData);
  if (!row) return false;

  switch (item.kind) {
    case 'record_session_result': {
      const input = recordSessionResultSchema.safeParse(item.payload);
      return input.success && row.id === input.data.sessionId;
    }
    case 'create_planned_session':
      return createPlannedSessionSchema.safeParse(item.payload).success;
    case 'create_spontaneous_session':
      return createSpontaneousSessionSchema.safeParse(item.payload).success;
    case 'submit_weekly_review':
      return submitWeeklyReviewInputSchema.safeParse(item.payload).success;
  }
}
