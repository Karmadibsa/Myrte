import type { SupabaseClient } from '@supabase/supabase-js';

export async function getHomeSummary(client: SupabaseClient) {
  return client.rpc('get_home_summary');
}
