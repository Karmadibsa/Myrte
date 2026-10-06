import type { SupabaseClient } from '@supabase/supabase-js';
import type { OnboardingInput } from '@myrte/domain';

export async function completeOnboarding(client: SupabaseClient, input: OnboardingInput) {
  return client.rpc('complete_onboarding', {
    p_display_name: input.displayName,
    p_social_handle: input.socialHandle ?? '',
    p_current_situation: input.currentSituation,
    p_why_text: input.whyText ?? '',
    p_goal_text: input.goalText ?? '',
    p_realistic_min_sessions_per_week: input.realisticMinSessionsPerWeek,
    p_normal_sessions_per_week: input.normalSessionsPerWeek,
    p_activity_type_ids: input.activityTypeIds,
    p_timezone: input.timezone,
  });
}

export async function createCustomActivity(
  client: SupabaseClient,
  input: { label: string; supportsDuration?: boolean; supportsDistance?: boolean },
) {
  return client.rpc('create_custom_activity', {
    p_label: input.label.trim(),
    p_supports_duration: input.supportsDuration ?? true,
    p_supports_distance: input.supportsDistance ?? false,
  });
}

export async function getMyProfile(client: SupabaseClient) {
  return client.from('profiles').select('*').maybeSingle();
}

export async function getMyPracticeProfile(client: SupabaseClient) {
  return client.from('practice_profiles').select('*').maybeSingle();
}

export async function getMyActivityPreferences(client: SupabaseClient) {
  return client
    .from('user_activity_preferences')
    .select('activity_type_id, sort_order, activity_types(*)')
    .order('sort_order');
}

export type ProfileSettingsInput = {
  displayName: string;
  socialHandle?: string | null;
  currentSituation: 'starting' | 'restarting' | 'irregular' | 'stable' | 'other';
  whyText?: string | null;
  goalText?: string | null;
  realisticMinSessionsPerWeek: number;
  normalSessionsPerWeek: number;
  reviewDayOfWeek?: number | null;
  reviewTimeLocal?: string | null;
  timezone: string;
};

export async function updateProfileSettings(client: SupabaseClient, input: ProfileSettingsInput) {
  return client.rpc('update_profile_settings', {
    p_display_name: input.displayName,
    p_social_handle: input.socialHandle ?? '',
    p_current_situation: input.currentSituation,
    p_why_text: input.whyText ?? '',
    p_goal_text: input.goalText ?? '',
    p_realistic_min_sessions_per_week: input.realisticMinSessionsPerWeek,
    p_normal_sessions_per_week: input.normalSessionsPerWeek,
    p_review_day_of_week: input.reviewDayOfWeek ?? null,
    p_review_time_local: input.reviewTimeLocal ?? null,
    p_timezone: input.timezone,
  });
}

export async function getPracticeProfileChanges(client: SupabaseClient, limit = 25) {
  return client.from('practice_profile_changes')
    .select('id,field_name,old_value,new_value,source,changed_at')
    .order('changed_at', { ascending: false })
    .limit(limit);
}

export async function setActivityPreference(client: SupabaseClient, activityTypeId: string, sortOrder = 0) {
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError || !authData.user) return { data: null, error: authError ?? new Error('not_authenticated') };
  return client.from('user_activity_preferences').upsert({
    user_id: authData.user.id,
    activity_type_id: activityTypeId,
    sort_order: sortOrder,
  }, { onConflict: 'user_id,activity_type_id' }).select().single();
}

export async function removeActivityPreference(client: SupabaseClient, activityTypeId: string) {
  return client.from('user_activity_preferences').delete().eq('activity_type_id', activityTypeId);
}

export async function hideCustomActivity(client: SupabaseClient, activityTypeId: string) {
  return client.from('activity_types').update({ hidden_at: new Date().toISOString() }).eq('id', activityTypeId).eq('is_system', false).select().single();
}
