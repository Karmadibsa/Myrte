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
  return client.from('weekly_reviews').select('*').order('week_start', { ascending: false }).limit(limit);
}
