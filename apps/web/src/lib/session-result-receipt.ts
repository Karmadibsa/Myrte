import type { RecordSessionResultInput } from '@myrte/domain';
import { confirmedRpcRow } from './rpc-confirmation';

/**
 * Read-only receipt for an already submitted result. A completed session
 * alone does not prove that THIS browser request was accepted.
 *
 * No write is performed here. A missing row or mismatching idempotency
 * receipt is inconclusive, never permission to repeat the result RPC.
 */
export function confirmedOwnSessionResultReceipt(
  data: unknown,
  userId: string,
  sessionId: string,
  clientRequestId: string,
  resultStatus: RecordSessionResultInput['resultStatus'],
): { id: string } | null {
  if (!userId || !sessionId || !clientRequestId) return null;
  const row = confirmedRpcRow(data) as (Record<string, unknown> & { id: string }) | null;
  if (
    !row ||
    row.id !== sessionId ||
    row.user_id !== userId ||
    row.origin !== 'planned' ||
    row.result_client_request_id !== clientRequestId ||
    row.result_status !== resultStatus
  )
    return null;
  return { id: row.id };
}
