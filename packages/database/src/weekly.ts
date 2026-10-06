import type { SupabaseClient } from '@supabase/supabase-js';
import type { SubmitWeeklyReviewInput } from '@myrte/domain';

export async function submitWeeklyReview(client: SupabaseClient, input: SubmitWeeklyReviewInput) {
  return client.rpc('submit_weekly_review', {
    p_week_start: input.weekStart,
    p_helped_or_complicated_text: input.helpedOrComplicatedText,
    p_wants_change: input.wantsChange,
  });
}

export async function getWeeklyReviews(client: SupabaseClient, limit = 12) {
  return client.from('weekly_reviews').select('*').order('week_start', { ascending: false }).limit(limit);
}
