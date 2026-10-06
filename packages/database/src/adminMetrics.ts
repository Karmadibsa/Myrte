import type { SupabaseClient } from '@supabase/supabase-js';

export async function getAdminCohortOverview(client: SupabaseClient) {
  return client.rpc('admin_cohort_overview');
}

export async function getAdminParticipantSummary(client: SupabaseClient, participantCode: string) {
  return client.rpc('admin_participant_summary', { p_participant_code: participantCode });
}

export async function getAdminH1WeeklyMetrics(client: SupabaseClient, weekStart: string) {
  return client.rpc('admin_h1_weekly_metrics', { p_week_start: weekStart });
}

export async function getAdminH2Metrics(client: SupabaseClient) {
  return client.rpc('admin_h2_metrics');
}

export async function getAdminStudyStatus(client: SupabaseClient) {
  return client.rpc('admin_study_status');
}

export async function getAdminTechnicalSummary(client: SupabaseClient) {
  return client.rpc('admin_technical_summary');
}

export async function getAdminNotificationHealth(client: SupabaseClient) {
  return client.rpc('admin_notification_health');
}

export async function getAdminParticipantList(client: SupabaseClient) {
  return client.rpc('admin_participant_list');
}
