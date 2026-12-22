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

/** Règle de l'Annexe E.2 du Livrable 2 qui a décidé du classement (migration 0144). */
export type AdminH1Reason =
  | 'pending'
  | 'stopped_early'
  | 'no_unforeseen'
  | 'favorable'
  | 'load_stop'
  | 'unmanaged'
  | 'final_missing'
  | 'divergence'
  | 'conflicting'
  | 'partial';

export type AdminH1Classification = {
  counts: Record<AdminH1Category, number>;
  /** Personnes retirées de l'étude, hors classement. */
  withdrawn: number;
  evaluable: number;
  verdict: 'supported' | 'not_supported' | 'undecided' | 'insufficient';
  participants: Array<{
    participant_code: string;
    category: AdminH1Category;
    reason: AdminH1Reason;
    /** Le motif d'arrêt « ne convenait pas » a un commentaire à lire. */
    needs_reading: boolean;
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

export type AdminMilestoneState = 'received' | 'open' | 'missed' | 'upcoming' | 'not_planned';

/** État des questionnaires par participant (migration 0136) : aucune réponse, aucune activité. */
export type AdminParticipantFollowup = {
  as_of: string;
  participants: Array<{
    participant_code: string;
    j1: string;
    /** 1 le jour de J1 ; 0 ou moins avant le premier lundi. */
    study_day: number;
    milestones: Array<{
      key: 'J0' | 'J14' | 'J28' | 'J42';
      state: AdminMilestoneState;
      opens_on: string;
      closes_on: string;
    }>;
  }>;
};

export async function getAdminParticipantFollowup(client: SupabaseClient) {
  return client.rpc('admin_participant_followup');
}

/** Lecture du Livrable 2, §3.3 : au moins 3 avis, plus de la moitié aidés, aucune pression. */
export type AdminH2Reading = 'too_few' | 'encouraging' | 'not_encouraging';

export type AdminH2Mechanism = {
  key: 'circle' | 'support' | 'outings' | 'challenges' | 'community';
  label: string;
  trace_available: boolean;
  /** null quand l'exposition n'est pas mesurée (sorties, défi coopératif). */
  exposed: number | null;
  effective: number | null;
  motivation: Record<string, number>;
  maintenance: Record<string, number>;
  pressure_reported: number;
  /** Mêmes nombres sans ce que le compte du concepteur a émis (migration 0146). */
  exposed_without_creator: number | null;
  effective_without_creator: number;
  reading: AdminH2Reading;
  reading_without_creator: AdminH2Reading;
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

export type AdminPlatformActivity = {
  enrollment_open: boolean;
  max_participants: number;
  participants: number;
  friend_requests_pending: number;
  friend_requests_24h: number;
  invites_active: number;
  encouragements_24h: number;
  thresholds: { requests_24h: number; encouragements_24h: number; invites_24h: number };
  to_review: Array<{
    actor: string;
    requests_24h: number;
    encouragements_24h: number;
    invites_24h: number;
  }>;
};

export type AdminPendingSocial = {
  friend_requests: Array<{ id: string; created_at: string; from: string; to: string }>;
  invitations: Array<{
    id: string;
    created_at: string;
    expires_at: string;
    used_count: number;
    max_uses: number;
    creator: string;
  }>;
};

export async function getAdminPlatformActivity(client: SupabaseClient) {
  return client.rpc('admin_platform_activity');
}

export async function getAdminPendingSocial(client: SupabaseClient, limit = 50) {
  return client.rpc('admin_list_pending_social', { p_limit: limit });
}

export async function cancelAdminFriendRequest(client: SupabaseClient, requestId: string) {
  return client.rpc('admin_cancel_friend_request', { p_request_id: requestId });
}

export async function revokeAdminInvitation(client: SupabaseClient, invitationId: string) {
  return client.rpc('admin_revoke_invitation', { p_invitation_id: invitationId });
}

export async function setAdminEnrollmentOpen(client: SupabaseClient, open: boolean) {
  return client.rpc('admin_set_enrollment_open', { p_open: open });
}

export async function getAdminAccountSignupOpen(client: SupabaseClient) {
  return client.rpc('admin_get_account_signup_open');
}

export async function setAdminAccountSignupOpen(client: SupabaseClient, open: boolean) {
  return client.rpc('admin_set_account_signup_open', { p_open: open });
}

export type AdminWaitlistOverview = {
  total: number;
  study_interested: number;
  not_notified: number;
  by_source: Record<string, number>;
  entries: Array<{
    id: string;
    email: string;
    source: string;
    created_at: string;
    notified: boolean;
  }>;
};

export async function getAdminWaitlistOverview(client: SupabaseClient, limit = 100) {
  return client.rpc('admin_waitlist_overview', { p_limit: limit });
}

/**
 * Inscription publique : `anon` n'a pas d'EXECUTE direct sur les RPC ; l'appel passe
 * par la fonction serveur `waitlist` (supabase/functions/waitlist).
 */
export async function joinWaitlist(
  client: SupabaseClient,
  input: {
    email: string;
    consent: boolean;
    source?: 'signup_closed' | 'landing';
    noticeVersion?: string;
    studyInterest?: boolean | null;
  },
) {
  return client.functions.invoke('waitlist', {
    body: {
      action: 'join',
      email: input.email,
      consent: input.consent,
      source: input.source ?? 'signup_closed',
      noticeVersion: input.noticeVersion ?? 'notice-v2',
      studyInterest: input.studyInterest ?? null,
    },
  });
}

export async function leaveWaitlist(client: SupabaseClient, token: string) {
  return client.functions.invoke('waitlist', { body: { action: 'leave', token } });
}

export async function notifyAdminWaitlistOpen(client: SupabaseClient) {
  return client.rpc('admin_notify_waitlist_open');
}

export async function setAdminWaitlistRetention(client: SupabaseClient, days: number) {
  return client.rpc('admin_set_waitlist_retention', { p_days: days });
}

export type AdminContractAdherence = {
  context_breakdown_available: boolean;
  weeks: Array<{
    week_index: number;
    participants: number;
    done: number;
    initial_contract: number;
    active_contract: number;
    a_initial: number | null;
    a_actif: number | null;
  }>;
  participants: Array<{
    participant_code: string;
    week_index: number;
    paused: boolean;
    a_initial: number | null;
    a_actif: number | null;
  }>;
};

export async function getAdminContractAdherence(client: SupabaseClient) {
  return client.rpc('admin_contract_adherence');
}

export type AdminCommunityChallenge = {
  id: string;
  title: string;
  starts_on: string;
  ends_on: string;
  target_sessions: number;
  created_at: string;
  cancelled: boolean;
  status: 'upcoming' | 'active' | 'ended' | 'cancelled';
  participants_count: number;
  total_sessions: number;
  collective_pct: number;
};

export async function createAdminCommunityChallenge(
  client: SupabaseClient,
  input: { title: string; startsOn: string; endsOn: string; targetSessions: number },
) {
  return client.rpc('admin_create_community_challenge', {
    p_title: input.title,
    p_starts_on: input.startsOn,
    p_ends_on: input.endsOn,
    p_target_sessions: input.targetSessions,
  });
}

export async function getAdminCommunityChallenges(client: SupabaseClient) {
  return client.rpc('admin_list_community_challenges');
}

export async function cancelAdminCommunityChallenge(client: SupabaseClient, challengeId: string) {
  return client.rpc('admin_cancel_community_challenge', { p_challenge_id: challengeId });
}

export type AdminSocialContent = {
  posts: Array<{
    id: string;
    author: string;
    body: string;
    has_photo: boolean;
    visibility: 'friends' | 'close_friends';
    created_at: string;
    hidden: boolean;
  }>;
  comments: Array<{
    id: string;
    post_id: string;
    author: string;
    body: string;
    created_at: string;
    hidden: boolean;
  }>;
  posts_more: boolean;
  comments_more: boolean;
};

export async function getAdminSocialContent(
  client: SupabaseClient,
  limit = 50,
  before: { posts?: string | null | undefined; comments?: string | null | undefined } = {},
) {
  return client.rpc('admin_list_social_content', {
    p_limit: limit,
    p_posts_before: before.posts ?? null,
    p_comments_before: before.comments ?? null,
  });
}

export async function setAdminContentHidden(
  client: SupabaseClient,
  kind: 'post' | 'comment',
  id: string,
  hidden: boolean,
) {
  return client.rpc('admin_set_content_hidden', { p_kind: kind, p_id: id, p_hidden: hidden });
}

/** Noms écrits par les participants (migration 0145) : visibles à partir de `min_people` personnes. */
export type AdminCustomLabels = {
  min_people: number;
  cohort_size: number;
  groups: Array<{
    kind: 'tags' | 'sports';
    creators: number;
    distinct_labels: number;
    hidden_labels: number;
    labels: Array<{ label: string; people: number }>;
  }>;
};

export async function getAdminCustomLabels(client: SupabaseClient) {
  return client.rpc('admin_custom_labels');
}

/** Compte du concepteur ou de test, hors statistiques (migration 0144). */
export type AdminStatisticsExclusion = { kind: 'creator' | 'test' | null; automatic: boolean };

export async function getAdminStatisticsExclusion(client: SupabaseClient, participantCode: string) {
  return client.rpc('admin_statistics_exclusion', { p_participant_code: participantCode });
}

export async function setAdminStatisticsExclusion(
  client: SupabaseClient,
  participantCode: string,
  kind: AdminStatisticsExclusion['kind'],
) {
  return client.rpc('admin_set_statistics_exclusion', {
    p_participant_code: participantCode,
    p_kind: kind,
  });
}

/** KPI 2 du CDC V2 §7.2, sur les semaines terminées (migration 0146). */
export type AdminAdaptationCounts = {
  weeks: number;
  active_contract: number;
  adapted: number;
  adapted_minutes: number;
  adapted_meters: number;
  /** Dénivelé positif noté comme réalisé (0155), jamais le dénivelé seulement prévu. */
  adapted_gain_meters: number;
  moved: number;
  moved_done: number;
  plan_b: number;
  plan_b_done: number;
  d_adapt: number | null;
  r_replan: number | null;
};

export type AdminAdaptationMetrics = {
  total: AdminAdaptationCounts;
  participants: Array<AdminAdaptationCounts & { participant_code: string }>;
};

export async function getAdminAdaptationMetrics(client: SupabaseClient) {
  return client.rpc('admin_adaptation_metrics');
}

/** KPI 5 du CDC V2 §7.2 : notes chiffrées seulement, une par personne et par échéance (0147). */
export type AdminAnswerEvolution = {
  answers: Array<{
    participant_code: string;
    milestone: 'J0' | 'J14' | 'J28' | 'J42';
    item: string;
    value: number;
  }>;
};

export async function getAdminAnswerEvolution(client: SupabaseClient) {
  return client.rpc('admin_answer_evolution');
}

/** Régularité seul, à deux ou en groupe (migration 0146). `unknown` : réponse absente. */
export type AdminCompanyAdherence = {
  contexts: Array<{
    key: 'solo' | 'duo' | 'group' | 'unknown';
    people: number;
    planned: number;
    done: number;
    rate: number | null;
  }>;
};

export async function getAdminCompanyAdherence(client: SupabaseClient) {
  return client.rpc('admin_company_adherence');
}
