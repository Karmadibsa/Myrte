import type { SupabaseClient } from '@supabase/supabase-js';

export async function getMyStudyContext(client: SupabaseClient) {
  return client.rpc('get_my_study_context');
}

export async function getMyStudyActions(client: SupabaseClient) {
  return client.rpc('get_my_study_actions');
}

export async function withdrawFromStudy(client: SupabaseClient) {
  return client.rpc('withdraw_from_study');
}
