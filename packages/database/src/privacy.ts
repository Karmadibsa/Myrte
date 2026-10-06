import type { SupabaseClient } from '@supabase/supabase-js';

export type SharingAudience = 'friend' | 'close_friend';
export type SharingPermissionKey =
  | 'completed_activity'
  | 'activity_type'
  | 'result_status'
  | 'planned_activity'
  | 'planned_day'
  | 'planned_exact_time'
  | 'duration_distance'
  | 'moved_cancelled'
  | 'goal_text'
  | 'feeling'
  | 'reasons';

export async function getSharingPresets(client: SupabaseClient) {
  return client.from('sharing_presets').select('*').order('permission_key').order('audience');
}

export async function setSharingPreset(
  client: SupabaseClient,
  audience: SharingAudience,
  permissionKey: SharingPermissionKey,
  allowed: boolean,
) {
  return client.rpc('set_sharing_preset', {
    p_audience: audience,
    p_permission_key: permissionKey,
    p_allowed: allowed,
  });
}

export async function getPersonSharingOverrides(client: SupabaseClient, viewerUserId: string) {
  return client.from('sharing_person_overrides').select('*').eq('viewer_user_id', viewerUserId).order('permission_key');
}

export async function setPersonSharingOverride(
  client: SupabaseClient,
  viewerUserId: string,
  permissionKey: SharingPermissionKey,
  allowed: boolean,
) {
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError || !authData.user) return { data: null, error: authError ?? new Error('not_authenticated') };
  return client.from('sharing_person_overrides').upsert({
    owner_user_id: authData.user.id,
    viewer_user_id: viewerUserId,
    permission_key: permissionKey,
    allowed,
  }, { onConflict: 'owner_user_id,viewer_user_id,permission_key' }).select().single();
}

export async function clearPersonSharingOverride(
  client: SupabaseClient,
  viewerUserId: string,
  permissionKey: SharingPermissionKey,
) {
  return client.from('sharing_person_overrides').delete().eq('viewer_user_id', viewerUserId).eq('permission_key', permissionKey);
}

export async function getEffectiveSharingForPerson(client: SupabaseClient, viewerUserId: string) {
  return client.rpc('get_effective_sharing_for_person', { p_viewer_user_id: viewerUserId });
}
