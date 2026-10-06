import type { SupabaseClient } from '@supabase/supabase-js';

export type NotificationCategory =
  | 'session_reminder'
  | 'weekly_review_reminder'
  | 'encouragement_received'
  | 'support_request_received'
  | 'friendship_action';

export async function getNotificationPreferences(client: SupabaseClient) {
  return client.from('notification_preferences').select('*').order('category');
}

export async function setNotificationPreference(
  client: SupabaseClient,
  category: NotificationCategory,
  enabled: boolean,
  quietHoursStart?: string | null,
  quietHoursEnd?: string | null,
) {
  return client.rpc('set_notification_preference', {
    p_category: category,
    p_enabled: enabled,
    p_quiet_hours_start: quietHoursStart ?? null,
    p_quiet_hours_end: quietHoursEnd ?? null,
  });
}

export async function setNotificationQuietHours(
  client: SupabaseClient,
  quietHoursStart: string | null,
  quietHoursEnd: string | null,
) {
  return client.rpc('set_notification_quiet_hours', {
    p_quiet_hours_start: quietHoursStart,
    p_quiet_hours_end: quietHoursEnd,
  });
}

export async function setPersonNotificationPreference(
  client: SupabaseClient,
  sourceUserId: string,
  category: NotificationCategory,
  enabled: boolean,
) {
  return client.rpc('set_person_notification_preference', {
    p_source_user_id: sourceUserId,
    p_category: category,
    p_enabled: enabled,
  });
}

export async function getPersonNotificationPreferences(client: SupabaseClient, sourceUserId: string) {
  return client.from('notification_person_preferences')
    .select('*')
    .eq('source_user_id', sourceUserId)
    .order('category');
}

export async function clearPersonNotificationPreference(
  client: SupabaseClient,
  sourceUserId: string,
  category: NotificationCategory,
) {
  return client.rpc('clear_person_notification_preference', {
    p_source_user_id: sourceUserId,
    p_category: category,
  });
}
