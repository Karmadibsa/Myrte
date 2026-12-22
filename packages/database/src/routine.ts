import type { SupabaseClient } from '@supabase/supabase-js';
import type { DayMoment } from '@myrte/domain';
import type { SessionCompany } from './sessions';

/** Un créneau de la Semaine-Type (migration 0143). `weekday` absent : séance à placer. */
export interface RoutineSlot {
  id: string;
  activity_type_id: string;
  activity_label: string;
  weekday: number | null;
  moment: DayMoment | null;
  fixed_time: string | null;
  planned_duration_minutes: number | null;
  planned_distance_meters: number | null;
  company: SessionCompany | null;
  plan_b_description: string | null;
}

export interface Routine {
  /** Premier lundi (ou semaine d'inscription) que la Semaine-Type remplit. */
  starts_on: string;
  slots: RoutineSlot[];
}

export interface WeekContract {
  week_start: string;
  locked: boolean;
  planned_count: number;
  paused: boolean;
  /** Nombre choisi pour une semaine allégée, sinon `null`. */
  target_count: number | null;
  has_routine: boolean;
}

export async function getMyRoutine(client: SupabaseClient) {
  return client.rpc('get_my_routine');
}

/** Crée le créneau, ou le remplace si son identifiant existe déjà. */
export async function saveMyRoutineSlot(
  client: SupabaseClient,
  slot: Omit<RoutineSlot, 'activity_label'>,
) {
  return client.rpc('save_my_routine_slot', {
    p_id: slot.id,
    p_activity_type_id: slot.activity_type_id,
    p_weekday: slot.weekday,
    p_moment: slot.moment,
    p_fixed_time: slot.fixed_time,
    p_planned_duration_minutes: slot.planned_duration_minutes,
    p_planned_distance_meters: slot.planned_distance_meters,
    p_company: slot.company,
    p_plan_b_description: slot.plan_b_description,
  });
}

export async function deleteMyRoutineSlot(client: SupabaseClient, slotId: string) {
  return client.rpc('delete_my_routine_slot', { p_id: slotId });
}

export async function getMyWeekContract(client: SupabaseClient, weekStart: string) {
  return client.rpc('get_my_week_contract', { p_week_start: weekStart });
}

/** Pause, semaine allégée (`targetCount`), ou retour à la semaine prévue. Aucune séance annulée. */
export async function setMyWeekPause(
  client: SupabaseClient,
  input: { weekStart: string; paused: boolean; targetCount: number | null },
) {
  return client.rpc('set_my_week_pause', {
    p_week_start: input.weekStart,
    p_paused: input.paused,
    p_target_count: input.targetCount,
  });
}
