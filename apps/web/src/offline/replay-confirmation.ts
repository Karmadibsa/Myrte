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
  expectedUserId?: string,
): boolean {
  const row = confirmedRpcRow(responseData) as (Record<string, unknown> & { id: string }) | null;
  if (!row || (expectedUserId && row.user_id !== expectedUserId)) return false;

  switch (item.kind) {
    case 'record_session_result': {
      const input = recordSessionResultSchema.safeParse(item.payload);
      return (
        input.success &&
        row.id === input.data.sessionId &&
        row.result_status === input.data.resultStatus &&
        row.result_client_request_id === input.data.clientRequestId
      );
    }
    case 'create_planned_session': {
      const input = createPlannedSessionSchema.safeParse(item.payload);
      return (
        input.success &&
        typeof input.data.clientRequestId === 'string' &&
        row.client_request_id === input.data.clientRequestId &&
        row.origin === 'planned'
      );
    }
    case 'create_spontaneous_session': {
      const input = createSpontaneousSessionSchema.safeParse(item.payload);
      return (
        input.success &&
        row.client_request_id === input.data.clientRequestId &&
        row.origin === 'spontaneous'
      );
    }
    case 'submit_weekly_review': {
      const input = submitWeeklyReviewInputSchema.safeParse(item.payload);
      return (
        input.success &&
        row.week_start === input.data.weekStart &&
        row.last_client_request_id === input.data.clientRequestId
      );
    }
  }
}
