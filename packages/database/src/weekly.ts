import type { SupabaseClient } from '@supabase/supabase-js';
import { submitWeeklyReviewInputSchema, type SubmitWeeklyReviewInput } from '@myrte/domain';

export async function submitWeeklyReview(client: SupabaseClient, input: SubmitWeeklyReviewInput) {
  const validated = submitWeeklyReviewInputSchema.parse(input);
  return client.rpc('submit_weekly_review', {
    p_week_start: validated.weekStart,
    p_helped_or_complicated_text: validated.helpedOrComplicatedText,
    p_wants_change: validated.wantsChange,
    p_expected_updated_at: validated.expectedUpdatedAt ?? null,
    p_client_request_id: validated.clientRequestId,
  });
}

export async function getWeeklyReviews(client: SupabaseClient, limit = 12) {
  return client
    .from('weekly_reviews')
    .select('*')
    .order('week_start', { ascending: false })
    .limit(limit);
}

/**
 * READ ONLY: the most recent request identifier on a weekly review is a
 * positive confirmation if matched, but a missing match does NOT prove that
 * the previous RPC failed (a more recent update may have replaced it).
 */
export async function findOwnWeeklyReviewReceipt(
  client: SupabaseClient,
  userId: string,
  clientRequestId: string,
  weekStart: string,
) {
  if (!userId || !clientRequestId || !weekStart)
    throw new Error('review_receipt_requires_identity');
  const before = await client.auth.getSession();
  const initialSession = before.data.session;
  if (
    before.error ||
    !initialSession ||
    initialSession.user.id !== userId ||
    !initialSession.access_token
  )
    throw new Error('review_receipt_account_changed');
  const initialToken = initialSession.access_token;
  const receipt = await client
    .from('weekly_reviews')
    .select('id,user_id,week_start,last_client_request_id')
    .eq('user_id', userId)
    .eq('week_start', weekStart)
    .eq('last_client_request_id', clientRequestId)
    .maybeSingle();
  const after = await client.auth.getSession();
  const finalSession = after.data.session;
  if (
    after.error ||
    !finalSession ||
    finalSession.user.id !== userId ||
    finalSession.access_token !== initialToken
  ) {
    throw new Error('review_receipt_account_changed');
  }
  return receipt;
}
