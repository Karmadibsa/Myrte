import type { SupabaseClient } from '@supabase/supabase-js';
import type { SetTrendStatusInput } from '@myrte/domain';

export async function evaluateTrends(client: SupabaseClient, asOf?: string) {
  return client.rpc('evaluate_trends', { p_as_of: asOf ?? new Date().toISOString().slice(0, 10) });
}

export async function getTrends(client: SupabaseClient, limit = 25) {
  return client.from('trends').select('*').order('generated_at', { ascending: false }).limit(limit);
}

export async function getTrendEvidence(client: SupabaseClient, trendId: string) {
  return client.from('trend_evidence').select('*').eq('trend_id', trendId).order('created_at', { ascending: true });
}

export async function setTrendStatus(client: SupabaseClient, input: SetTrendStatusInput) {
  return client.rpc('set_trend_status', {
    p_trend_id: input.trendId,
    p_status: input.status,
  });
}
