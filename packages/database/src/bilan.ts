import type { SupabaseClient } from '@supabase/supabase-js';

/** Quatre semaines, dont celle en cours, comparées aux quatre d'avant (migration 0151). */
export async function getMyBilanKpis(client: SupabaseClient) {
  return client.rpc('get_my_bilan_kpis');
}
