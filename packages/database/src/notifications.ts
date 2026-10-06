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
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError || !userData.user) return { data: null, error: userError ?? new Error('not_authenticated') };
  return client.from('notification_preferences').upsert({
    user_id: userData.user.id,
    category,
    enabled,
    quiet_hours_start: quietHoursStart ?? null,
    quiet_hours_end: quietHoursEnd ?? null,
  }, { onConflict: 'user_id,category' }).select().single();
}

export async function saveQuietHours(
  client: SupabaseClient,
  quietHoursStart: string | null,
  quietHoursEnd: string | null,
) {
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError || !userData.user) return { data: null, error: userError ?? new Error('not_authenticated') };
  return client.from('notification_preferences')
    .update({ quiet_hours_start: quietHoursStart, quiet_hours_end: quietHoursEnd })
    .eq('user_id', userData.user.id)
    .select();
}

export async function setPersonNotificationPreference(
  client: SupabaseClient,
  sourceUserId: string,
  category: NotificationCategory,
  enabled: boolean,
) {
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError || !userData.user) return { data: null, error: userError ?? new Error('not_authenticated') };
  return client.from('notification_person_preferences').upsert({
    user_id: userData.user.id,
    source_user_id: sourceUserId,
    category,
    enabled,
  }, { onConflict: 'user_id,source_user_id,category' }).select().single();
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
  return client.from('notification_person_preferences')
    .delete()
    .eq('source_user_id', sourceUserId)
    .eq('category', category);
}
