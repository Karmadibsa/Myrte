import type { SupabaseClient } from '@supabase/supabase-js';

export async function getMyStudyContext(client: SupabaseClient) {
  return client.rpc('get_my_study_context');
}

export async function getMyStudyActions(client: SupabaseClient) {
  return client.rpc('get_my_study_actions');
}

export async function withdrawFromStudy(client: SupabaseClient) {
  return client.rpc('withdraw_from_study');
}

/** Enrolment state, questionnaire due today and targets to show in it. */
export async function getMyStudyOverview(client: SupabaseClient) {
  return client.rpc('get_my_study_overview');
}

/** Joins the study. Both consents must be given explicitly by the person. */
export async function joinStudy(
  client: SupabaseClient,
  input: {
    adultAndInformed: boolean;
    dataConsent: boolean;
    noticeVersion: string;
    appVersion: string;
  },
) {
  return client.rpc('join_study', {
    p_adult_and_informed: input.adultAndInformed,
    p_data_consent: input.dataConsent,
    p_notice_version: input.noticeVersion,
    p_app_version: input.appVersion,
  });
}

export async function submitMyQuestionnaire(
  client: SupabaseClient,
  input: { milestone: string; answers: Record<string, unknown>; appVersion: string },
) {
  return client.rpc('submit_my_questionnaire', {
    p_milestone: input.milestone,
    p_answers: input.answers,
    p_app_version: input.appVersion,
  });
}

/** Postpones the questionnaire due today to tomorrow, once per milestone. */
export async function deferMyQuestionnaire(client: SupabaseClient, milestone: string) {
  return client.rpc('defer_my_questionnaire', { p_milestone: milestone });
}

/** État du retrait : choix fait ou non, et date de suppression automatique. */
export async function getMyWithdrawalStatus(client: SupabaseClient) {
  return client.rpc('get_my_withdrawal_status');
}

/** Choix après retrait : supprimer les réponses ou les garder pseudonymisées. */
export async function chooseStudyWithdrawalData(
  client: SupabaseClient,
  choice: 'delete' | 'keep_pseudonymised',
) {
  return client.rpc('choose_study_withdrawal_data', { p_choice: choice });
}
