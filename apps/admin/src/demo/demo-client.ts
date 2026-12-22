import type { SupabaseClient } from '@supabase/supabase-js';
import {
  buildAdherence,
  buildChallenges,
  buildCohortOverview,
  buildAdaptation,
  buildCompany,
  buildCustomLabels,
  buildEvolution,
  buildFeedback,
  buildFollowup,
  buildFunnel,
  buildH1WeeklyMetrics,
  buildH2Metrics,
  buildStudyStatus,
  buildGoalTrajectories,
  buildH1,
  buildH2,
  buildPending,
  buildParticipantList,
  buildParticipantSummary,
  buildPlatform,
  buildSankey,
  buildSocialContent,
  buildWaitlist,
  buildDemoParticipants,
} from './demo-data';

type Rpc = { data: unknown; error: { message: string; code?: string } | null };
const ok = (data: unknown): Rpc => ({ data, error: null });
const fail = (message: string, code = 'demo'): Rpc => ({ data: null, error: { message, code } });

const user = {
  id: 'demo-researcher',
  aud: 'authenticated',
  app_metadata: {},
  user_metadata: {},
  created_at: '2026-12-19T00:00:00.000Z',
};
const session = {
  access_token: 'demo-token',
  refresh_token: 'demo',
  expires_in: 86400,
  token_type: 'bearer',
  user,
};

/**
 * Faux client Supabase pour l'admin de démonstration : mêmes appels, mêmes pages, mêmes calculs
 * d'affichage ; seule la source des données change. Les actions (interrupteurs, masquage,
 * annulations) modifient un état en mémoire et disparaissent au rechargement.
 */
export function createDemoClient(): SupabaseClient {
  const ps = buildDemoParticipants();
  const platform = buildPlatform(ps);
  let signupOpen = true;
  const pending = buildPending();
  const waitlist = buildWaitlist();
  const challenges = buildChallenges();
  const content = buildSocialContent();
  const feedback = buildFeedback();

  // Comptes sortis des statistiques pendant la démo : l'état seul, sans recalcul.
  const excluded = new Map<string, 'creator' | 'test' | null>();
  const handlers: Record<string, (args: Record<string, unknown>) => Rpc> = {
    get_my_admin_roles: () => ok(['researcher_admin']),
    admin_cohort_overview: () => ok(buildCohortOverview(ps)),
    admin_participant_list: () => ok(buildParticipantList(ps)),
    admin_h1_weekly_metrics: () => ok(buildH1WeeklyMetrics(ps)),
    admin_h2_metrics: () => ok(buildH2Metrics(ps)),
    admin_participant_followup: () => ok(buildFollowup(ps)),
    admin_participant_summary: (a) => ok(buildParticipantSummary(ps, String(a.p_participant_code))),
    admin_list_feedback_reports: (a) =>
      ok(feedback.filter((f) => !a.p_status || f.status === a.p_status)),
    admin_update_feedback_report_status: (a) => {
      const report = feedback.find((f) => f.id === a.p_report_id);
      if (!report) return fail('feedback_report_not_found', 'P0002');
      report.status = a.p_status as typeof report.status;
      return ok(report);
    },
    admin_study_status: () => ok(buildStudyStatus(ps)),
    admin_study_funnel: () => ok(buildFunnel(ps)),
    admin_h1_classification: () => ok(buildH1(ps)),
    admin_h2_mechanisms: () => ok(buildH2(ps)),
    admin_group_sankey: () => ok(buildSankey(ps)),
    admin_goal_trajectories: () => ok(buildGoalTrajectories(ps)),
    admin_contract_adherence: () => ok(buildAdherence(ps)),
    admin_statistics_exclusion: (a) =>
      ok({ kind: excluded.get(String(a.p_participant_code)) ?? null, automatic: false }),
    admin_set_statistics_exclusion: (a) => {
      const kind = a.p_kind as 'creator' | 'test' | null;
      excluded.set(String(a.p_participant_code), kind);
      return ok({ kind, automatic: false });
    },
    admin_adaptation_metrics: () => ok(buildAdaptation(ps)),
    admin_answer_evolution: () => ok(buildEvolution(ps)),
    admin_company_adherence: () => ok(buildCompany(ps)),
    admin_custom_labels: () => ok(buildCustomLabels(ps)),
    admin_platform_activity: () =>
      ok({
        ...platform,
        friend_requests_pending: pending.friend_requests.length,
        invites_active: pending.invitations.length,
      }),
    admin_list_pending_social: () => ok(pending),
    admin_cancel_friend_request: (a) => {
      pending.friend_requests = pending.friend_requests.filter((r) => r.id !== a.p_request_id);
      return ok(true);
    },
    admin_revoke_invitation: (a) => {
      pending.invitations = pending.invitations.filter((r) => r.id !== a.p_invitation_id);
      return ok(true);
    },
    admin_set_enrollment_open: (a) => {
      platform.enrollment_open = Boolean(a.p_open);
      return ok(platform.enrollment_open);
    },
    admin_get_account_signup_open: () => ok(signupOpen),
    admin_set_account_signup_open: (a) => {
      signupOpen = Boolean(a.p_open);
      return ok(signupOpen);
    },
    admin_waitlist_overview: () => ok(waitlist),
    admin_notify_waitlist_open: () => {
      if (!signupOpen) return fail('signup_closed', '55000');
      const n = waitlist.entries.filter((e) => !e.notified).length;
      waitlist.entries.forEach((e) => {
        e.notified = true;
      });
      waitlist.not_notified = 0;
      return ok(n);
    },
    admin_list_community_challenges: () => ok({ challenges }),
    admin_create_community_challenge: (a) => {
      challenges.unshift({
        id: `demo-ch-${challenges.length + 1}`,
        title: String(a.p_title),
        starts_on: String(a.p_starts_on),
        ends_on: String(a.p_ends_on),
        target_sessions: Number(a.p_target_sessions),
        created_at: new Date().toISOString(),
        cancelled: false,
        status: 'upcoming',
        participants_count: 0,
        total_sessions: 0,
        collective_pct: 0,
      });
      return ok(challenges[0]!.id);
    },
    admin_cancel_community_challenge: (a) => {
      const c = challenges.find((x) => x.id === a.p_challenge_id);
      if (!c) return fail('challenge_not_found', 'P0002');
      c.cancelled = true;
      c.status = 'cancelled';
      return ok(true);
    },
    admin_list_social_content: () => ok(content),
    admin_set_content_hidden: (a) => {
      const list = a.p_kind === 'post' ? content.posts : content.comments;
      const item = list.find((x) => x.id === a.p_id);
      if (!item) return fail('content_not_found', 'P0002');
      item.hidden = Boolean(a.p_hidden);
      return ok(item.hidden);
    },
  };

  const client = {
    rpc: (name: string, args: Record<string, unknown> = {}) =>
      Promise.resolve(handlers[name]?.(args) ?? fail('demo_unavailable')),
    auth: {
      getSession: () => Promise.resolve({ data: { session }, error: null }),
      onAuthStateChange: (callback: (event: string, s: typeof session) => void) => {
        queueMicrotask(() => callback('SIGNED_IN', session));
        return { data: { subscription: { unsubscribe: () => undefined } } };
      },
      signOut: () => Promise.resolve({ error: null }),
      mfa: {
        getAuthenticatorAssuranceLevel: () =>
          Promise.resolve({ data: { currentLevel: 'aal2', nextLevel: 'aal2' }, error: null }),
      },
    },
  };
  return client as unknown as SupabaseClient;
}
