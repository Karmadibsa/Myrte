import type { SupabaseClient } from '@supabase/supabase-js';

export async function exportMyData(client: SupabaseClient) {
  return client.rpc('export_my_data');
}

export async function exportResearchData(client: SupabaseClient) {
  return client.rpc('admin_export_research');
}
