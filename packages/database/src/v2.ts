import type { SupabaseClient } from '@supabase/supabase-js';

import type { DayCondition } from '@myrte/domain';

export type { DayCondition };

/** Réponses à « Sans cette possibilité d'adaptation, qu'auriez-vous probablement fait ? » (0134). */
export const COUNTERFACTUAL_ANSWERS = [
  { value: 'as_planned', label: 'Réalisé la séance comme prévu' },
  { value: 'adapted_other', label: 'Adapté la séance autrement' },
  { value: 'postponed', label: 'Reporté la séance' },
  { value: 'cancelled', label: 'Annulé la séance' },
  { value: 'unknown', label: 'Je ne sais pas' },
  { value: 'no_answer', label: 'Je préfère ne pas répondre' },
] as const;
export type CounterfactualAnswer = (typeof COUNTERFACTUAL_ANSWERS)[number]['value'];

export interface SessionPlanBUpdate {
  id: string;
  plan_b_description: string | null;
  used_plan_b: boolean;
  day_conditions: DayCondition[];
  counterfactual_saved: boolean;
  counterfactual_answer: CounterfactualAnswer | null;
  result_status: string | null;
}

export interface SessionFlowSummary {
  window_days: number;
  planned_total: number;
  spontaneous_total: number;
  as_planned: number;
  plus: number;
  plan_b: number;
  adapted: number;
  rescheduled: number;
  pending: number;
  rest: number;
  cancelled: number;
  completed_total: number;
  saved_counterfactual: number;
}

export type FeedbackKind = 'bug' | 'idea';
export type FeedbackSeverity = 'blocking' | 'annoying' | 'minor' | 'suggestion';
export type FeedbackStatus = 'new' | 'triaged' | 'resolved' | 'wontfix';

export interface FeedbackReportRow {
  id: string;
  kind: FeedbackKind;
  route_path: string;
  category: string;
  severity: FeedbackSeverity;
  summary: string;
  status: FeedbackStatus;
  created_at: string;
}

export type CustomTagTone = 'plum' | 'mint' | 'sky' | 'amber' | 'neutral';

export interface CustomTagRow {
  id: string;
  label: string;
  tone: CustomTagTone;
  created_at: string;
}

/** Sets or clears the backup Plan B description on one of the user's sessions. */
export async function setSessionPlanB(
  client: SupabaseClient,
  input: { sessionId: string; planBDescription: string | null },
) {
  return client.rpc('set_session_plan_b', {
    p_session_id: input.sessionId,
    p_plan_b_description: input.planBDescription,
  });
}

/** Activates Plan B on a session with optional day condition and completion recording. */
export async function activateSessionPlanB(
  client: SupabaseClient,
  input: {
    sessionId: string;
    dayConditions?: DayCondition[] | null;
    markCompleted?: boolean;
    counterfactualAnswer?: CounterfactualAnswer | null;
  },
) {
  return client.rpc('activate_session_plan_b', {
    p_session_id: input.sessionId,
    p_day_conditions: input.dayConditions ?? null,
    p_mark_completed: input.markCompleted ?? false,
    p_counterfactual_answer: input.counterfactualAnswer ?? null,
  });
}

/** Fetches the 28-day (or custom window) Sankey flow breakdown for the current user. */
export async function getMySessionFlowSummary(client: SupabaseClient, days = 28) {
  return client.rpc('get_my_session_flow_summary', { p_days: days });
}

/** Submits a structured tester bug or feature idea report for the current user. */
export async function submitFeedbackReport(
  client: SupabaseClient,
  input: {
    kind: FeedbackKind;
    routePath: string;
    category: string;
    severity: FeedbackSeverity;
    summary: string;
    metadata?: Record<string, unknown>;
  },
) {
  return client.rpc('submit_feedback_report', {
    p_kind: input.kind,
    p_route_path: input.routePath,
    p_category: input.category,
    p_severity: input.severity,
    p_summary: input.summary,
    p_metadata: input.metadata ?? {},
  });
}

/** Lists the current user's recent feedback reports without exposing private user data across accounts. */
export async function getMyFeedbackReports(client: SupabaseClient, limit = 20) {
  return client.rpc('get_my_feedback_reports', { p_limit: limit });
}

/** Creates a custom personal tag for the authenticated user. */
export async function createCustomTag(
  client: SupabaseClient,
  input: { label: string; tone?: CustomTagTone },
) {
  return client.rpc('create_custom_tag', {
    p_label: input.label,
    p_tone: input.tone ?? 'plum',
  });
}

/** Deletes one of the authenticated user's custom tags by id. */
export async function deleteCustomTag(client: SupabaseClient, tagId: string) {
  return client.rpc('delete_custom_tag', { p_tag_id: tagId });
}

/** Lists all custom personal tags owned by the authenticated user. */
export async function getMyCustomTags(client: SupabaseClient) {
  return client.rpc('get_my_custom_tags');
}

/** Lists bug and idea reports for an AAL2 researcher or technical administrator. */
export async function getAdminFeedbackReports(
  client: SupabaseClient,
  input?: { status?: FeedbackStatus | null; limit?: number },
) {
  return client.rpc('admin_list_feedback_reports', {
    p_status: input?.status ?? null,
    p_limit: input?.limit ?? 50,
  });
}

/** Updates a feedback report triage status for an AAL2 administrator. */
export async function updateAdminFeedbackReportStatus(
  client: SupabaseClient,
  input: { reportId: string; status: FeedbackStatus },
) {
  return client.rpc('admin_update_feedback_report_status', {
    p_report_id: input.reportId,
    p_status: input.status,
  });
}
