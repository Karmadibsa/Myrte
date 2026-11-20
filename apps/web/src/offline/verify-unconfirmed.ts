import type { SupabaseClient } from '@supabase/supabase-js';
import {
  createPlannedSessionSchema,
  createSpontaneousSessionSchema,
  recordSessionResultSchema,
  submitWeeklyReviewInputSchema,
} from '@myrte/domain';
import {
  currentLocalPrivacyEpoch,
  isLocalPrivacyAvailable,
  localDb,
  type OfflineMutation,
} from './drafts';
import { isConfirmedOfflineReplay } from './replay-confirmation';
import { isCurrentPrivateSession } from '../lib/private-read-state';

type ReconciliationRow = Record<string, unknown>;

/**
 * Read-only evidence that the same operation was committed under the current
 * user. A matching session/date alone is NOT sufficient: request UUIDs must
 * agree. A later edit replacing a weekly review's last request intentionally
 * makes old submissions unverifiable by this method.
 */
export function isRecordedOfflineMutation(
  item: Pick<OfflineMutation, 'kind' | 'payload'>,
  row: unknown,
  userId: string,
): boolean {
  if (!userId || !row || typeof row !== 'object' || Array.isArray(row)) return false;
  const saved = row as ReconciliationRow;
  if (saved.user_id !== userId || !isConfirmedOfflineReplay(item, saved)) return false;

  switch (item.kind) {
    case 'create_planned_session':
      return saved.origin === 'planned';
    case 'create_spontaneous_session':
      return saved.origin === 'spontaneous';
    case 'record_session_result': {
      const input = recordSessionResultSchema.safeParse(item.payload);
      return input.success && saved.result_client_request_id === input.data.clientRequestId;
    }
    case 'submit_weekly_review':
      return true;
  }
}

/**
 * Verify the exact local operation observed before an asynchronous server
 * lookup still exists. An identical request recreated under the same key is
 * a different local record and cannot reuse the previous verification.
 */
export function isSameUnconfirmedSnapshot(
  before: OfflineMutation,
  after: OfflineMutation | undefined,
): boolean {
  return Boolean(
    after &&
    before.id === after.id &&
    before.userId === after.userId &&
    before.kind === after.kind &&
    before.status === 'failed' &&
    after.status === 'failed' &&
    before.lastError === 'rpc_unconfirmed' &&
    after.lastError === 'rpc_unconfirmed' &&
    before.createdAt === after.createdAt &&
    before.updatedAt === after.updatedAt &&
    before.attemptCount === after.attemptCount &&
    before.dispatchAttempted === after.dispatchAttempted &&
    before.uncertainServerOutcome === after.uncertainServerOutcome &&
    before.claimToken === after.claimToken &&
    // Timestamp resolution may coincide across tabs; the per-mutation opaque
    // action revision must still match (legacy rows can omit this field).
    before.actionRevision === after.actionRevision &&
    JSON.stringify(before.payload) === JSON.stringify(after.payload),
  );
}

async function readRecordedMutation(client: SupabaseClient, item: OfflineMutation, userId: string) {
  switch (item.kind) {
    case 'create_planned_session': {
      const parsed = createPlannedSessionSchema.safeParse(item.payload);
      if (!parsed.success || !parsed.data.clientRequestId) return null;
      const { data, error } = await client
        .from('sessions')
        .select('id,user_id,origin,client_request_id')
        .eq('user_id', userId)
        .eq('client_request_id', parsed.data.clientRequestId)
        .maybeSingle();
      if (error) throw new Error('reconciliation_lookup_failed');
      return data;
    }
    case 'create_spontaneous_session': {
      const parsed = createSpontaneousSessionSchema.safeParse(item.payload);
      if (!parsed.success) return null;
      const { data, error } = await client
        .from('sessions')
        .select('id,user_id,origin,client_request_id')
        .eq('user_id', userId)
        .eq('client_request_id', parsed.data.clientRequestId)
        .maybeSingle();
      if (error) throw new Error('reconciliation_lookup_failed');
      return data;
    }
    case 'record_session_result': {
      const parsed = recordSessionResultSchema.safeParse(item.payload);
      if (!parsed.success) return null;
      const { data, error } = await client
        .from('sessions')
        .select('id,user_id,result_status,result_client_request_id')
        .eq('user_id', userId)
        .eq('id', parsed.data.sessionId)
        .maybeSingle();
      if (error) throw new Error('reconciliation_lookup_failed');
      return data;
    }
    case 'submit_weekly_review': {
      const parsed = submitWeeklyReviewInputSchema.safeParse(item.payload);
      if (!parsed.success) return null;
      const { data, error } = await client
        .from('weekly_reviews')
        .select('id,user_id,week_start,last_client_request_id')
        .eq('user_id', userId)
        .eq('week_start', parsed.data.weekStart)
        .maybeSingle();
      if (error) throw new Error('reconciliation_lookup_failed');
      return data;
    }
  }
}

/**
 * Never changes IndexedDB or performs a business RPC. The UI must not
 * translate "not_confirmed" into "the server did not commit": permissions,
 * later updates, and an unavailable record can all yield no match.
 */
export async function verifyUnconfirmedOfflineMutation(
  client: SupabaseClient,
  userId: string,
  mutationId: string,
): Promise<'confirmed' | 'not_confirmed' | 'obsolete'> {
  if (!userId || !mutationId || !isLocalPrivacyAvailable()) return 'obsolete';
  const epoch = currentLocalPrivacyEpoch();
  const { data: authBefore, error: beforeError } = await client.auth.getSession();
  if (
    beforeError ||
    authBefore.session?.user.id !== userId ||
    !authBefore.session.access_token ||
    epoch !== currentLocalPrivacyEpoch() ||
    !isLocalPrivacyAvailable()
  ) {
    return 'obsolete';
  }
  const scope = { ownerId: userId, accessToken: authBefore.session.access_token };
  const item = await localDb.mutations.get(mutationId);
  if (epoch !== currentLocalPrivacyEpoch() || !isLocalPrivacyAvailable()) return 'obsolete';
  if (
    !item ||
    item.userId !== userId ||
    item.status !== 'failed' ||
    item.lastError !== 'rpc_unconfirmed'
  )
    return 'obsolete';

  const serverRow = await readRecordedMutation(client, item, userId);
  const { data: authAfter, error: afterError } = await client.auth.getSession();
  if (
    afterError ||
    !isCurrentPrivateSession(scope, authAfter.session) ||
    epoch !== currentLocalPrivacyEpoch() ||
    !isLocalPrivacyAvailable()
  ) {
    return 'obsolete';
  }

  // If another tab discarded, retried, changed or purged this operation
  // during the server read, its old answer cannot be applied to the UI.
  const current = await localDb.mutations.get(mutationId);
  if (
    epoch !== currentLocalPrivacyEpoch() ||
    !isLocalPrivacyAvailable() ||
    !isSameUnconfirmedSnapshot(item, current)
  )
    return 'obsolete';

  // The IndexedDB read is asynchronous too: a new login for the SAME user
  // must never inherit the old session's confirmed reconciliation.
  const { data: finalAuth, error: finalError } = await client.auth.getSession();
  if (
    finalError ||
    !isCurrentPrivateSession(scope, finalAuth.session) ||
    epoch !== currentLocalPrivacyEpoch() ||
    !isLocalPrivacyAvailable()
  ) {
    return 'obsolete';
  }
  return isRecordedOfflineMutation(item, serverRow, userId) ? 'confirmed' : 'not_confirmed';
}
