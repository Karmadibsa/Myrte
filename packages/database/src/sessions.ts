import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CreatePlannedSessionInput,
  CreateSpontaneousSessionInput,
  DeletePlannedSessionInput,
  RecordSessionResultInput,
  RescheduleSessionInput,
  UpdatePlannedSessionInput,
} from '@myrte/domain';

export async function createPlannedSession(
  client: SupabaseClient,
  input: CreatePlannedSessionInput,
) {
  const plan = {
    p_activity_type_id: input.activityTypeId,
    p_planning_precision: input.planningPrecision,
    p_planned_date: input.plannedDate ?? null,
    p_planned_time: input.plannedTime ?? null,
    p_planned_week_start: input.plannedWeekStart ?? null,
    p_planned_duration_minutes: input.plannedDurationMinutes ?? null,
    p_planned_distance_meters: input.plannedDistanceMeters ?? null,
    p_intention_note: input.intentionNote ?? null,
    p_client_request_id: input.clientRequestId ?? null,
  };
  // Un Plan B ou un repère de la journée : même création, complétée dans la même transaction.
  if (input.planBDescription || input.plannedMoment)
    return client.rpc('create_prepared_session', {
      ...plan,
      p_planned_moment: input.plannedMoment ?? null,
      p_plan_b_description: input.planBDescription ?? null,
    });
  return client.rpc('create_planned_session', plan);
}

export async function createSpontaneousSession(
  client: SupabaseClient,
  input: CreateSpontaneousSessionInput,
) {
  return client.rpc('create_spontaneous_session_idempotent', {
    p_activity_type_id: input.activityTypeId,
    p_actual_started_at: input.actualStartedAt,
    p_client_request_id: input.clientRequestId,
    p_actual_duration_minutes: input.actualDurationMinutes ?? null,
    p_actual_distance_meters: input.actualDistanceMeters ?? null,
    p_feeling_score: input.feelingScore ?? null,
  });
}

export async function rescheduleSession(client: SupabaseClient, input: RescheduleSessionInput) {
  return client.rpc('reschedule_session', {
    p_session_id: input.sessionId,
    p_expected_updated_at: input.expectedUpdatedAt,
    p_new_precision: input.planningPrecision,
    p_new_date: input.plannedDate ?? null,
    p_new_time: input.plannedTime ?? null,
    p_new_week_start: input.plannedWeekStart ?? null,
  });
}

export async function updatePlannedSession(
  client: SupabaseClient,
  input: UpdatePlannedSessionInput,
) {
  const plan = {
    p_session_id: input.sessionId,
    p_expected_updated_at: input.expectedUpdatedAt,
    p_activity_type_id: input.activityTypeId,
    p_planning_precision: input.planningPrecision,
    p_planned_date: input.plannedDate ?? null,
    p_planned_time: input.plannedTime ?? null,
    p_planned_week_start: input.plannedWeekStart ?? null,
    p_planned_duration_minutes: input.plannedDurationMinutes ?? null,
    p_planned_distance_meters: input.plannedDistanceMeters ?? null,
    p_intention_note: input.intentionNote ?? null,
    p_primary_reason_id: input.primaryReasonId ?? null,
    p_secondary_reason_ids: input.secondaryReasonIds,
    p_reason_free_text: input.reasonFreeText ?? null,
  };
  // Absents : le Plan B et le repère de la séance restent comme ils sont.
  if (input.planBDescription !== undefined || input.plannedMoment !== undefined)
    return client.rpc('update_prepared_session', {
      ...plan,
      p_planned_moment: input.plannedMoment ?? null,
      p_plan_b_description: input.planBDescription ?? null,
    });
  return client.rpc('update_planned_session', plan);
}

export async function deletePlannedSession(
  client: SupabaseClient,
  input: DeletePlannedSessionInput,
) {
  return client.rpc('delete_planned_session', {
    p_session_id: input.sessionId,
    p_expected_updated_at: input.expectedUpdatedAt,
  });
}

export async function recordSessionResult(client: SupabaseClient, input: RecordSessionResultInput) {
  const adaptation = input.adaptation;
  return client.rpc('record_session_result_idempotent', {
    p_session_id: input.sessionId,
    p_expected_updated_at: input.expectedUpdatedAt,
    p_result_status: input.resultStatus,
    p_actual_started_at: input.actualStartedAt ?? null,
    p_actual_duration_minutes: input.actualDurationMinutes ?? null,
    p_actual_distance_meters: input.actualDistanceMeters ?? null,
    p_actual_activity_type_id: input.actualActivityTypeId ?? null,
    p_feeling_score: input.feelingScore ?? null,
    p_primary_reason_id: input.primaryReasonId ?? null,
    p_secondary_reason_ids: input.secondaryReasonIds,
    p_reason_free_text: input.reasonFreeText ?? null,
    p_changed_duration: adaptation?.changedDuration ?? false,
    p_changed_distance: adaptation?.changedDistance ?? false,
    p_changed_activity: adaptation?.changedActivity ?? false,
    p_changed_timing: adaptation?.changedTiming ?? false,
    p_changed_perceived_intensity: adaptation?.changedPerceivedIntensity ?? false,
    p_changed_other: adaptation?.changedOther ?? false,
    p_adaptation_other_text: adaptation?.otherText ?? null,
    p_client_request_id: input.clientRequestId,
    p_day_conditions: input.dayConditions ?? [],
  });
}

export async function getSession(client: SupabaseClient, sessionId: string) {
  return client.from('sessions').select('*').eq('id', sessionId).single();
}

export async function getRecentSessions(client: SupabaseClient, limit = 25) {
  return client.from('sessions').select('*').order('created_at', { ascending: false }).limit(limit);
}

export async function getSessionHistory(client: SupabaseClient, limit = 50) {
  return client.rpc('get_my_session_history', { p_limit: limit });
}

export type SessionCompany = 'solo' | 'duo' | 'group';

export async function setMySessionCompany(
  client: SupabaseClient,
  sessionId: string,
  company: SessionCompany,
) {
  return client.rpc('set_my_session_company', { p_session_id: sessionId, p_company: company });
}

export type SessionMeasures = {
  feelingScore: number | null;
  actualDurationMinutes: number | null;
  actualDistanceMeters: number | null;
};

/** Complète les champs encore vides d'une séance tout juste enregistrée ; n'écrase jamais rien. */
export async function addMySessionMeasures(
  client: SupabaseClient,
  sessionId: string,
  measures: SessionMeasures,
) {
  return client.rpc('add_my_session_measures', {
    p_session_id: sessionId,
    p_feeling_score: measures.feelingScore,
    p_actual_duration_minutes: measures.actualDurationMinutes,
    p_actual_distance_meters: measures.actualDistanceMeters,
  });
}

export async function getSessionDetail(client: SupabaseClient, sessionId: string) {
  return client.rpc('get_my_session_detail', { p_session_id: sessionId });
}

export async function getWeekSessions(client: SupabaseClient, weekStart: string) {
  return client.rpc('get_week_sessions', { p_week_start: weekStart });
}

export async function getSystemAndOwnActivityTypes(client: SupabaseClient) {
  return client
    .from('activity_types')
    .select('*')
    .is('hidden_at', null)
    .order('is_system', { ascending: false })
    .order('label');
}

export async function getReasonCatalog(client: SupabaseClient) {
  return client.from('reason_catalog').select('*').eq('active', true).order('sort_order');
}

export async function getSessionFeeling(client: SupabaseClient, sessionId: string) {
  return client.from('session_feelings').select('*').eq('session_id', sessionId).maybeSingle();
}

export async function getSessionReasons(client: SupabaseClient, sessionId: string) {
  return client
    .from('session_result_reasons')
    .select('*, reason_catalog(*)')
    .eq('session_id', sessionId)
    .order('priority');
}

/**
 * READ ONLY: locate a potentially accepted session request. An empty result
 * is inconclusive, not proof the earlier RPC failed. Supabase RLS must still
 * restrict sessions to the signed-in owner.
 */
export async function findOwnSessionReceipt(
  client: SupabaseClient,
  userId: string,
  clientRequestId: string,
  origin: 'planned' | 'spontaneous',
) {
  if (!userId || !clientRequestId) throw new Error('session_receipt_requires_identity');
  const before = await client.auth.getSession();
  const beforeSession = before.data.session;
  if (
    before.error ||
    !beforeSession ||
    beforeSession.user.id !== userId ||
    !beforeSession.access_token
  )
    throw new Error('session_receipt_account_changed');
  const originalToken = beforeSession.access_token;
  const receipt = await client
    .from('sessions')
    .select('id,user_id,origin,client_request_id')
    .eq('user_id', userId)
    .eq('client_request_id', clientRequestId)
    .eq('origin', origin)
    .maybeSingle();
  const after = await client.auth.getSession();
  const afterSession = after.data.session;
  if (
    after.error ||
    !afterSession ||
    afterSession.user.id !== userId ||
    afterSession.access_token !== originalToken
  ) {
    throw new Error('session_receipt_account_changed');
  }
  return receipt;
}
