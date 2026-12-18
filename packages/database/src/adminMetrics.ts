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

export async function getAdminRecentTechnicalEvents(client: SupabaseClient, limit = 50) {
  return client.rpc('admin_recent_technical_events', { p_limit: limit });
}

export async function resolveAdminTechnicalEvent(client: SupabaseClient, eventId: string) {
  return client.rpc('admin_resolve_technical_event', { p_event_id: eventId });
}

export type AdminFunnelStep = { key: string; label: string; count: number };
export type AdminStudyFunnel = {
  enrolled: number;
  withdrawn: number;
  steps: AdminFunnelStep[];
  volet_e_responses: number;
};

export type AdminH1Category = 'favorable' | 'unfavorable' | 'mixed' | 'not_evaluable' | 'pending';

export type AdminH1Classification = {
  counts: Record<AdminH1Category, number>;
  evaluable: number;
  verdict: 'supported' | 'not_supported' | 'insufficient';
  participants: Array<{
    participant_code: string;
    category: AdminH1Category;
    unforeseen: boolean;
    adjustment_traced: boolean;
    c1: number | null;
    c2a: number | null;
    d1: number | null;
    d2: string | null;
    d3: boolean | null;
  }>;
};

export async function getAdminStudyFunnel(client: SupabaseClient) {
  return client.rpc('admin_study_funnel');
}

export async function getAdminH1Classification(client: SupabaseClient) {
  return client.rpc('admin_h1_classification');
}

export type AdminH2Mechanism = {
  key: 'circle' | 'support' | 'outings' | 'challenges' | 'community';
  label: string;
  trace_available: boolean;
  exposed: number | null;
  effective: number | null;
  motivation: Record<string, number>;
  maintenance: Record<string, number>;
  pressure_reported: number;
};

export type AdminH2Mechanisms = {
  cohort_size: number;
  final_questionnaires: number;
  mechanisms: AdminH2Mechanism[];
  support_24h_link: {
    requests: number;
    no_session_in_window: number;
    by_final_state: Record<string, number>;
  };
};

export async function getAdminH2Mechanisms(client: SupabaseClient) {
  return client.rpc('admin_h2_mechanisms');
}

export type AdminGroupSankey = {
  sessions: number;
  rest_available: boolean;
  source_to_context: Array<{ source: string; context: string; count: number }>;
  context_to_outcome: Array<{ context: string; outcome: string; count: number }>;
};

export async function getAdminGroupSankey(client: SupabaseClient) {
  return client.rpc('admin_group_sankey');
}

export type AdminGoalTrajectories = {
  goals: number;
  series: Array<{
    participant_code: string;
    category: 'sport_cap' | 'wellbeing';
    unit: string | null;
    start_value: number | null;
    points: Array<{ day: number; value: number }>;
  }>;
};

export async function getAdminGoalTrajectories(client: SupabaseClient) {
  return client.rpc('admin_goal_trajectories');
}
