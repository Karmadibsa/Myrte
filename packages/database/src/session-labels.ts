import type { SupabaseClient } from '@supabase/supabase-js';

/** Étiquettes et dénivelé d'une séance ou d'un créneau (migration 0152). */
export interface SessionDetailsInput {
  label_keys: string[];
  custom_tag_ids: string[];
  elevation_gain_meters: number | null;
  elevation_loss_meters: number | null;
}
export interface SessionDetails extends SessionDetailsInput {
  session_id: string;
  label_group: string;
}
export interface RoutineSlotDetails extends SessionDetailsInput {
  slot_id: string;
}

const params = (input: SessionDetailsInput) => ({
  p_label_keys: input.label_keys,
  p_custom_tag_ids: input.custom_tag_ids,
  p_elevation_gain_meters: input.elevation_gain_meters,
  p_elevation_loss_meters: input.elevation_loss_meters,
});

export async function getSessionDetails(client: SupabaseClient, sessionId: string) {
  return client.rpc('get_session_details', { p_session_id: sessionId });
}

/** Remplace les détails de la séance : renvoyer la même demande ne change rien. */
export async function setSessionDetails(
  client: SupabaseClient,
  sessionId: string,
  input: SessionDetailsInput,
) {
  return client.rpc('set_session_details', { p_session_id: sessionId, ...params(input) });
}

export async function getMyRoutineDetails(client: SupabaseClient) {
  return client.rpc('get_my_routine_details');
}

export async function setMyRoutineSlotDetails(
  client: SupabaseClient,
  slotId: string,
  input: SessionDetailsInput,
) {
  return client.rpc('set_my_routine_slot_details', { p_slot_id: slotId, ...params(input) });
}

export async function getMyBilanElevation(client: SupabaseClient) {
  return client.rpc('get_my_bilan_elevation');
}
