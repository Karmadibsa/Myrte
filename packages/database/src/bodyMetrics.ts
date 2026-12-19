import type { SupabaseClient } from '@supabase/supabase-js';

/** Version du texte de consentement présenté à la personne (art. 9.2.a RGPD). */
export const BODY_METRICS_NOTICE_VERSION = 'body-metrics-v1';

/** État du suivi du poids : consentement actif et mesures, privés. */
export async function getMyBodyMetrics(client: SupabaseClient) {
  return client.rpc('get_my_body_metrics');
}

export async function grantMyBodyMetricsConsent(
  client: SupabaseClient,
  noticeVersion: string = BODY_METRICS_NOTICE_VERSION,
) {
  return client.rpc('grant_my_body_metrics_consent', { p_notice_version: noticeVersion });
}

/** Retire le consentement et supprime les mesures dans la même transaction. */
export async function withdrawMyBodyMetricsConsent(client: SupabaseClient) {
  return client.rpc('withdraw_my_body_metrics_consent');
}

export async function recordMyWeight(client: SupabaseClient, kg: number, recordedOn?: string) {
  return client.rpc('record_my_body_metric', {
    p_metric: 'weight_kg',
    p_value: kg,
    ...(recordedOn ? { p_recorded_on: recordedOn } : {}),
  });
}

export async function deleteMyWeight(client: SupabaseClient, recordedOn: string) {
  return client.rpc('delete_my_body_metric', {
    p_metric: 'weight_kg',
    p_recorded_on: recordedOn,
  });
}
