import type { SupabaseClient } from '@supabase/supabase-js';
import type { SetTrendStatusInput } from '@myrte/domain';

export async function evaluateTrends(client: SupabaseClient) {
  return client.rpc('evaluate_trends');
}

export async function getTrends(client: SupabaseClient, limit = 25) {
  return client.from('trends').select('*').order('generated_at', { ascending: false }).limit(limit);
}

export async function getTrendEvidence(client: SupabaseClient, trendId: string) {
  return client
    .from('trend_evidence')
    .select('*')
    .eq('trend_id', trendId)
    .order('created_at', { ascending: true });
}

export async function getTrendEvidenceDetails(client: SupabaseClient, trendId: string) {
  return client.rpc('get_trend_evidence_details', { p_trend_id: trendId });
}

export async function setTrendStatus(client: SupabaseClient, input: SetTrendStatusInput) {
  return client.rpc('set_trend_status', {
    p_trend_id: input.trendId,
    p_status: input.status,
  });
}
