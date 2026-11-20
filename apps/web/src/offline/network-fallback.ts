import type { SupabaseClient } from '@supabase/supabase-js';
import { queueOfflineMutation, type QueueableMutation } from './mutations';
import { isRetriableTransportError } from './retry-policy';

/**
 * A lost response may mean that the RPC was already applied. Only offer the
 * person a manual local fallback on transport uncertainty, never automatically
 * issue another server request.
 */
export function isUncertainNetworkFailure(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const message = 'message' in error && typeof error.message === 'string' ? error.message : '';
  return isRetriableTransportError(message);
}

/**
 * A user-authorized fallback. Recheck Auth before touching IndexedDB because
 * an account may change between the failed RPC and the user's decision.
 * The EXACT original payload and clientRequestId are preserved for idempotence.
 */
export async function saveUncertainSubmissionLocally(
  client: SupabaseClient,
  userId: string,
  mutation: QueueableMutation,
  expectedAccessToken: string,
): Promise<void> {
  if (!userId || !expectedAccessToken) {
    throw new Error('offline_fallback_requires_session');
  }
  const { data, error } = await client.auth.getSession();
  if (
    error ||
    data.session?.user.id !== userId ||
    data.session?.access_token !== expectedAccessToken
  ) {
    throw new Error('offline_fallback_session_changed');
  }
  await queueOfflineMutation(
    client,
    { ownerId: userId, accessToken: expectedAccessToken },
    mutation,
    { origin: 'uncertain' },
  );
}
