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
  return client.rpc('get_my_sharing_presets');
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
  return client.rpc('get_my_person_sharing_overrides', { p_viewer_user_id: viewerUserId });
}

export async function setPersonSharingOverride(
  client: SupabaseClient,
  viewerUserId: string,
  permissionKey: SharingPermissionKey,
  allowed: boolean,
) {
  return client.rpc('set_person_sharing_override', {
    p_viewer_user_id: viewerUserId,
    p_permission_key: permissionKey,
    p_allowed: allowed,
  });
}

export async function clearPersonSharingOverride(
  client: SupabaseClient,
  viewerUserId: string,
  permissionKey: SharingPermissionKey,
) {
  return client.rpc('clear_person_sharing_override', {
    p_viewer_user_id: viewerUserId,
    p_permission_key: permissionKey,
  });
}

export async function getSessionSharingOverrides(client: SupabaseClient, sessionId: string) {
  return client.rpc('get_my_session_sharing_overrides', {
    p_session_id: sessionId,
  });
}

export async function setSessionSharingOverride(
  client: SupabaseClient,
  sessionId: string,
  viewerUserId: string,
  permissionKey: SharingPermissionKey,
  allowed: boolean,
) {
  return client.rpc('set_session_sharing_override', {
    p_session_id: sessionId,
    p_viewer_user_id: viewerUserId,
    p_permission_key: permissionKey,
    p_allowed: allowed,
  });
}

export async function clearSessionSharingOverride(
  client: SupabaseClient,
  sessionId: string,
  viewerUserId: string,
  permissionKey: SharingPermissionKey,
) {
  return client.rpc('clear_session_sharing_override', {
    p_session_id: sessionId,
    p_viewer_user_id: viewerUserId,
    p_permission_key: permissionKey,
  });
}

export async function getEffectiveSharingForPerson(client: SupabaseClient, viewerUserId: string) {
  return client.rpc('get_effective_sharing_for_person', { p_viewer_user_id: viewerUserId });
}

export type SessionVisibilityLevel = 'private' | 'close_friends' | 'friends';
export type SessionVisibility = {
  session_id: string;
  /** Choix fait sur cette séance ; null quand elle suit les réglages généraux. */
  level: SessionVisibilityLevel | null;
  usual: SessionVisibilityLevel;
};

export async function getMySessionVisibility(client: SupabaseClient, sessionId: string) {
  return client.rpc('get_my_session_visibility', { p_session_id: sessionId });
}

/** `null` : la séance suit de nouveau les réglages généraux. */
export async function setMySessionVisibility(
  client: SupabaseClient,
  sessionId: string,
  level: SessionVisibilityLevel | null,
) {
  return client.rpc('set_my_session_visibility', { p_session_id: sessionId, p_level: level });
}
