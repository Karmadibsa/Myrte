import { confirmedRpcRow } from './rpc-confirmation';

/**
 * A read-only server lookup must return the EXACT request previously sent.
 * The database lookup independently filters by authenticated user and request
 * UUID under RLS; this check also guards the browser against malformed,
 * incomplete or inconsistent responses before discarding a private draft.
 */
export function confirmedOwnSessionReceipt(
  data: unknown,
  userId: string,
  clientRequestId: string,
  origin: 'planned' | 'spontaneous',
): { id: string } | null {
  if (!userId || !clientRequestId) return null;
  const row = confirmedRpcRow(data) as (Record<string, unknown> & { id: string }) | null;
  if (
    !row ||
    row.user_id !== userId ||
    row.client_request_id !== clientRequestId ||
    row.origin !== origin
  )
    return null;
  return { id: row.id };
}

/** An old week request may no longer be the last one: absence is inconclusive. */
export function confirmedOwnWeeklyReviewReceipt(
  data: unknown,
  userId: string,
  clientRequestId: string,
  weekStart: string,
): { id: string } | null {
  if (!userId || !clientRequestId || !weekStart) return null;
  const row = confirmedRpcRow(data) as (Record<string, unknown> & { id: string }) | null;
  if (
    !row ||
    row.user_id !== userId ||
    row.last_client_request_id !== clientRequestId ||
    row.week_start !== weekStart
  )
    return null;
  return { id: row.id };
}
