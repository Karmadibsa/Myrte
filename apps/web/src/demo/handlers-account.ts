/** Profil, étude, confidentialité, notifications, étiquettes, retours et poids. */
import type { StudyTargets } from '../study/questionnaire';
import { addDays, monday, nowIso, parisDay, parisInstant, today } from './dates';
import { recordGoalValue } from './handlers-sessions';
import {
  clock,
  invalid,
  list,
  missing,
  newId,
  numberOrNull,
  text,
  textOrNull,
  type Args,
  type Handler,
} from './rpc';
import type { World } from './world';

const SHARING_KEYS = [
  'completed_activity',
  'activity_type',
  'result_status',
  'planned_activity',
  'planned_day',
  'planned_exact_time',
  'duration_distance',
  'moved_cancelled',
  'goal_text',
  'feeling',
  'reasons',
];
const NOTICE_VERSION = 'notice-v2';

function setSharing(world: World, audience: string, permission_key: string, allowed: boolean) {
  const row = world.sharing.find(
    (item) => item.audience === audience && item.permission_key === permission_key,
  );
  if (row) row.allowed = allowed;
  else world.sharing.push({ audience, permission_key, allowed });
}
function effectiveSharing(world: World, viewerId: string, key: string): boolean {
  const override = world.person_sharing[viewerId]?.[key];
  if (override !== undefined) return override;
  const preset = (audience: string) =>
    world.sharing.find((row) => row.audience === audience && row.permission_key === key)?.allowed;
  const close = world.people.find((person) => person.user_id === viewerId)?.close;
  return (close ? preset('close_friend') : undefined) ?? preset('friend') ?? false;
}

function studyTargets(world: World): StudyTargets {
  return {
    weekly_sessions: world.practice?.normal_sessions_per_week ?? null,
    goals: world.goals.flatMap((goal) =>
      goal.status === 'active' && goal.category !== 'regularity'
        ? [
            {
              id: goal.id,
              category: goal.category,
              title: goal.title,
              unit: goal.unit,
              current_value: goal.current_value,
              target_value: goal.target_value,
            },
          ]
        : [],
    ),
  };
}
const participating = (world: World) =>
  world.study.participant !== null && world.study.participant.withdrawn_at === null;

function participant(world: World) {
  const row = world.study.participant;
  if (!row || row.withdrawn_at) throw invalid('not_participating');
  return row;
}

const profileView = (args: Args) => ({
  display_name: text(args.p_display_name),
  social_handle: textOrNull(args.p_social_handle)?.toLowerCase() ?? null,
  timezone: textOrNull(args.p_timezone) ?? 'Europe/Paris',
});
const practiceView = (args: Args) => ({
  current_situation: text(args.p_current_situation),
  why_text: textOrNull(args.p_why_text),
  goal_text: textOrNull(args.p_goal_text),
  realistic_min_sessions_per_week: Number(args.p_realistic_min_sessions_per_week),
  normal_sessions_per_week: Number(args.p_normal_sessions_per_week),
});
const TRACKED = [
  'current_situation',
  'goal_text',
  'realistic_min_sessions_per_week',
  'normal_sessions_per_week',
] as const;

function exportData(world: World) {
  const mine = <T extends object>(rows: T[]) =>
    rows.map((row) => ({ ...row, user_id: world.user_id }));
  return {
    export_version: 'myrte-user-export-v5',
    generated_at: nowIso(),
    demo: 'Données fictives de la démo Myrte.',
    profile: world.profile,
    practice_profile: world.practice,
    practice_profile_changes: world.practice_changes,
    activity_preferences: mine(world.preferences),
    sessions: world.sessions,
    session_planning_events: mine(world.moves),
    weekly_reviews: world.reviews,
    weekly_adjustments: [],
    trends: world.trends,
    goals: mine(world.goals),
    goal_entries: mine(
      world.goals.flatMap((goal) => goal.entries.map((entry) => ({ goal_id: goal.id, ...entry }))),
    ),
    custom_tags: mine(world.tags),
    feedback_reports: mine(world.feedback),
    routine_slots: mine(world.routine),
    routine_events: [],
    session_details: Object.entries(world.session_details).map(([session_id, row]) => ({
      session_id,
      user_id: world.user_id,
      ...row,
    })),
    session_visibility: Object.entries(world.session_visibility).map(([session_id, level]) => ({
      session_id,
      user_id: world.user_id,
      level,
    })),
    routine_slot_details: Object.entries(world.slot_details).map(([slot_id, row]) => ({
      slot_id,
      user_id: world.user_id,
      ...row,
    })),
    weekly_contracts: mine(world.week_choices),
    session_result_reasons: world.reasons,
    planning_event_reasons: [],
    session_adaptations: Object.entries(world.adaptations).map(([session_id, row]) => ({
      session_id,
      ...row,
    })),
    session_feelings: Object.entries(world.feelings).map(([session_id, feeling_score]) => ({
      session_id,
      feeling_score,
    })),
    trend_evidence: [],
    friendships: world.people.map(({ friendship_id, status }) => ({ friendship_id, status })),
    close_friend_flags: world.people
      .filter((person) => person.close)
      .map((person) => ({ friend_user_id: person.user_id })),
    blocked_users: world.blocked,
    sharing_presets: world.sharing,
    sharing_person_overrides: [],
    session_sharing_overrides: world.session_sharing,
    encouragements: world.encouragements,
    support_requests_sent: world.support_sent,
    support_requests_received: world.support_inbox,
    notification_preferences: Object.entries(world.notifications).map(([category, enabled]) => ({
      category,
      enabled,
    })),
    notification_person_preferences: [],
    study: world.study.participant ? { ...world.study.participant, actions: [] } : null,
  };
}

export const accountHandlers: Record<string, Handler> = {
  get_my_admin_roles: () => [],

  complete_onboarding: (world, args) => {
    if (world.profile) return null;
    world.profile = {
      user_id: world.user_id,
      ...profileView(args),
      review_day_of_week: null,
      review_time_local: null,
      onboarding_completed_at: nowIso(),
      created_at: nowIso(),
    };
    world.practice = { user_id: world.user_id, ...practiceView(args) };
    world.preferences = list<string>(args.p_activity_type_ids).map((activity_type_id, index) => ({
      activity_type_id,
      sort_order: index,
    }));
    return null;
  },
  update_profile_settings: (world, args) => {
    if (!world.profile || !world.practice) throw missing('profile');
    const next = practiceView(args);
    const review = {
      review_day_of_week: numberOrNull(args.p_review_day_of_week),
      review_time_local: clock(args.p_review_time_local),
    };
    const log = (field_name: string, old_value: unknown, new_value: unknown) => {
      if (old_value === new_value) return;
      world.practice_changes.unshift({
        id: newId(),
        user_id: world.user_id,
        field_name,
        old_value,
        new_value,
        source: 'settings',
        changed_at: nowIso(),
      });
    };
    for (const field of TRACKED) log(field, world.practice[field], next[field]);
    log('review_day_of_week', world.profile.review_day_of_week, review.review_day_of_week);
    log('review_time_local', world.profile.review_time_local, review.review_time_local);
    Object.assign(world.profile, profileView(args), review);
    Object.assign(world.practice, next);
    return world.practice;
  },
  create_custom_activity: (world, args) => {
    const row = {
      id: newId(),
      canonical_key: null,
      label: text(args.p_label),
      is_system: false,
      owner_user_id: world.user_id,
      supports_duration: args.p_supports_duration !== false,
      supports_distance: args.p_supports_distance === true,
      hidden_at: null,
      created_at: nowIso(),
    };
    world.activities.push(row);
    return row;
  },
  hide_custom_activity: (world, args) => {
    const row = world.activities.find(
      (item) => item.id === args.p_activity_type_id && !item.is_system,
    );
    if (!row) throw missing('custom_activity');
    row.hidden_at ??= nowIso();
    world.preferences = world.preferences.filter((item) => item.activity_type_id !== row.id);
    return true;
  },
  set_activity_preference: (world, args) => {
    const id = text(args.p_activity_type_id);
    world.preferences = world.preferences.filter((item) => item.activity_type_id !== id);
    if (args.p_enabled)
      world.preferences.push({ activity_type_id: id, sort_order: Number(args.p_sort_order ?? 0) });
    return true;
  },
  delete_my_account: (world, args) => {
    if (args.p_confirmation !== 'SUPPRIMER') throw invalid('confirmation_required');
    world.registered = false;
    world.profile = null;
    world.practice = null;
    return { deleted: true };
  },
  export_my_data: (world) => exportData(world),

  get_my_study_overview: (world) => {
    const base = { notice_version: NOTICE_VERSION, due: null, completed: [], targets: null };
    if (!participating(world))
      return {
        ...base,
        enrollment: world.study.participant ? 'closed' : 'open',
        participating: false,
        withdrawn: world.study.participant !== null,
      };
    const { due, deferred, completed } = world.study;
    return {
      ...base,
      enrollment: 'closed',
      participating: true,
      withdrawn: false,
      due: due && {
        ...due,
        available_until: addDays(today(), 4),
        can_defer: due.kind !== 'initial' && !deferred.includes(due.milestone),
        deferred: deferred.includes(due.milestone),
      },
      completed,
      targets: studyTargets(world),
    };
  },
  join_study: (world, args) => {
    if (args.p_adult_and_informed !== true || args.p_data_consent !== true)
      throw invalid('consent_required');
    if (world.study.participant)
      return { participant_code: world.study.participant.participant_code, already: true };
    world.study.participant = {
      participant_code: 'P42',
      enrolled_at: nowIso(),
      withdrawn_at: null,
      choice: null,
      choice_at: null,
    };
    world.study.due = { milestone: 'J0', kind: 'initial', study_day: 0 };
    return { participant_code: 'P42', already: false };
  },
  submit_my_questionnaire: (world, args) => {
    participant(world);
    const milestone = text(args.p_milestone);
    const known = world.study.completed.find((row) => row.milestone === milestone);
    const due = world.study.due;
    if (!due || due.milestone !== milestone) {
      if (known) return { milestone, submitted_at: known.submitted_at, already: true };
      throw invalid('questionnaire_not_due');
    }
    const answers = (args.p_answers ?? {}) as Record<string, Record<string, number> | undefined>;
    const values = { ...answers.goal_values, ...answers.goal_scores };
    for (const [id, value] of Object.entries(values))
      if (
        world.goals.some(
          (goal) =>
            goal.id === id &&
            (answers.goal_values?.[id] !== undefined || goal.category === 'wellbeing'),
        )
      )
        recordGoalValue(world, id, Number(value));
    const submitted_at = nowIso();
    world.study.completed = [
      ...world.study.completed.filter((row) => row.milestone !== milestone),
      { milestone, kind: due.kind, submitted_at },
    ];
    world.study.due = null;
    return { milestone, submitted_at, already: false };
  },
  defer_my_questionnaire: (world, args) => {
    participant(world);
    const milestone = text(args.p_milestone);
    if (world.study.due?.milestone !== milestone || world.study.due.kind === 'initial')
      throw invalid('questionnaire_not_deferrable');
    world.study.deferred.push(milestone);
    return { milestone, deferred_until: addDays(today(), 1) };
  },
  withdraw_from_study: (world) => {
    const row = world.study.participant;
    if (!row) throw missing('study_participant');
    const already = row.withdrawn_at !== null;
    row.withdrawn_at ??= nowIso();
    world.study.due = null;
    return [{ withdrawn_at: row.withdrawn_at, already_withdrawn: already }];
  },
  get_my_withdrawal_status: (world) => {
    const row = world.study.participant;
    if (!row?.withdrawn_at) return { withdrawn: false };
    return {
      withdrawn: true,
      withdrawn_at: row.withdrawn_at,
      choice: row.choice,
      choice_at: row.choice_at,
      auto_delete_on: addDays(parisDay(new Date(row.withdrawn_at)), 30),
    };
  },
  choose_study_withdrawal_data: (world, args) => {
    const row = world.study.participant;
    if (!row?.withdrawn_at) throw invalid('not_withdrawn');
    if (row.choice !== 'delete') {
      row.choice = text(args.p_choice);
      row.choice_at = nowIso();
      if (row.choice === 'delete') world.study.completed = [];
    }
    return { choice: row.choice, choice_at: row.choice_at };
  },
  get_my_study_context: (world) => {
    const row = world.study.participant;
    if (!row) return [];
    return [
      {
        participant_code: row.participant_code,
        study_version: 'myrte-v2',
        app_version_at_entry: 'démo',
        enrolled_at: row.enrolled_at,
        consent_verified_at: row.enrolled_at,
        research_data_allowed: true,
        withdrawn_at: row.withdrawn_at,
        study_completed_at: null,
      },
    ];
  },
  get_my_study_actions: () => [],

  get_my_sharing_presets: (world) => world.sharing,
  set_sharing_preset: (world, args) => {
    const audience = text(args.p_audience);
    const key = text(args.p_permission_key);
    const allowed = args.p_allowed === true;
    const friendAllowed = world.sharing.some(
      (row) => row.audience === 'friend' && row.permission_key === key && row.allowed,
    );
    if (audience === 'close_friend' && !allowed && friendAllowed)
      throw invalid('close_friend_cannot_be_more_restrictive');
    setSharing(world, audience, key, allowed);
    if (audience === 'friend' && allowed) setSharing(world, 'close_friend', key, true);
    return { owner_user_id: world.user_id, audience, permission_key: key, allowed };
  },
  get_my_person_sharing_overrides: (world, args) =>
    Object.entries(world.person_sharing[text(args.p_viewer_user_id)] ?? {}).map(
      ([permission_key, allowed]) => ({ permission_key, allowed }),
    ),
  set_person_sharing_override: (world, args) => {
    const rules = (world.person_sharing[text(args.p_viewer_user_id)] ??= {});
    rules[text(args.p_permission_key)] = args.p_allowed === true;
    return true;
  },
  clear_person_sharing_override: (world, args) => {
    delete world.person_sharing[text(args.p_viewer_user_id)]?.[text(args.p_permission_key)];
    return true;
  },
  get_effective_sharing_for_person: (world, args) =>
    SHARING_KEYS.map((permission_key) => ({
      permission_key,
      allowed: effectiveSharing(world, text(args.p_viewer_user_id), permission_key),
    })),
  get_my_session_sharing_overrides: (world, args) =>
    world.session_sharing
      .filter((row) => row.session_id === args.p_session_id)
      .map(({ session_id: _session, ...row }) => ({
        ...row,
        viewer_display_name:
          world.people.find((person) => person.user_id === row.viewer_user_id)?.display_name ??
          'Membre',
      })),
  set_session_sharing_override: (world, args) => {
    accountHandlers.clear_session_sharing_override!(world, args);
    world.session_sharing.push({
      session_id: text(args.p_session_id),
      viewer_user_id: text(args.p_viewer_user_id),
      permission_key: text(args.p_permission_key),
      allowed: args.p_allowed === true,
      updated_at: nowIso(),
    });
    return true;
  },
  clear_session_sharing_override: (world, args) => {
    world.session_sharing = world.session_sharing.filter(
      (row) =>
        row.session_id !== args.p_session_id ||
        row.viewer_user_id !== args.p_viewer_user_id ||
        row.permission_key !== args.p_permission_key,
    );
    return true;
  },

  get_my_notification_preferences: (world) =>
    Object.entries(world.notifications).map(([category, enabled]) => ({
      category,
      enabled,
      quiet_hours_start: world.quiet_hours.start,
      quiet_hours_end: world.quiet_hours.end,
    })),
  set_notification_preference: (world, args) => {
    const category = text(args.p_category);
    world.notifications[category] = args.p_enabled === true;
    if (args.p_quiet_hours_start) {
      world.quiet_hours = {
        start: clock(args.p_quiet_hours_start),
        end: clock(args.p_quiet_hours_end),
      };
    }
    return {
      user_id: world.user_id,
      category,
      enabled: world.notifications[category],
      quiet_hours_start: world.quiet_hours.start,
      quiet_hours_end: world.quiet_hours.end,
    };
  },
  set_notification_quiet_hours: (world, args) => {
    world.quiet_hours = {
      start: clock(args.p_quiet_hours_start),
      end: clock(args.p_quiet_hours_end),
    };
    return Object.keys(world.notifications).length;
  },
  get_my_person_notification_preferences: (world, args) =>
    Object.entries(world.person_notifications[text(args.p_source_user_id)] ?? {}).map(
      ([category, enabled]) => ({ category, enabled }),
    ),
  set_person_notification_preference: (world, args) => {
    const rules = (world.person_notifications[text(args.p_source_user_id)] ??= {});
    rules[text(args.p_category)] = args.p_enabled === true;
    return true;
  },
  clear_person_notification_preference: (world, args) => {
    delete world.person_notifications[text(args.p_source_user_id)]?.[text(args.p_category)];
    return true;
  },
  // La démo n'enregistre jamais d'appareil : aucune notification ne partira.
  get_my_push_subscriptions: () => [],
  register_push_subscription: () => {
    throw invalid('demo_unavailable');
  },
  revoke_push_subscription: () => true,
  revoke_all_push_subscriptions: () => 0,

  get_my_custom_tags: (world) => world.tags,
  create_custom_tag: (world, args) => {
    const label = text(args.p_label);
    if (world.tags.some((tag) => tag.label.toLowerCase() === label.toLowerCase()))
      throw invalid('tag_already_exists');
    const tag = {
      id: newId(),
      label,
      tone: textOrNull(args.p_tone) ?? 'plum',
      created_at: nowIso(),
    };
    world.tags.push(tag);
    return tag;
  },
  delete_custom_tag: (world, args) => {
    world.tags = world.tags.filter((tag) => tag.id !== args.p_tag_id);
    for (const row of [
      ...Object.values(world.session_details),
      ...Object.values(world.slot_details),
    ])
      row.custom_tag_ids = row.custom_tag_ids.filter((id) => id !== args.p_tag_id);
    return { deleted_id: args.p_tag_id };
  },

  submit_feedback_report: (world, args) => {
    const report = {
      id: newId(),
      kind: text(args.p_kind),
      route_path: text(args.p_route_path),
      category: text(args.p_category),
      severity: text(args.p_severity),
      summary: text(args.p_summary),
      status: 'new',
      created_at: nowIso(),
    };
    world.feedback.unshift(report);
    return report;
  },
  get_my_feedback_reports: (world, args) => world.feedback.slice(0, Number(args.p_limit ?? 20)),

  get_my_body_metrics: (world) => world.body,
  grant_my_body_metrics_consent: (world, args) => {
    world.body.consent = { notice_version: text(args.p_notice_version), granted_at: nowIso() };
    return world.body;
  },
  withdraw_my_body_metrics_consent: (world) => {
    world.body = { consent: null, entries: [] };
    return world.body;
  },
  record_my_body_metric: (world, args) => {
    if (!world.body.consent) throw invalid('consent_required');
    const recorded_on = textOrNull(args.p_recorded_on) ?? today();
    world.body.entries = [
      ...world.body.entries.filter((entry) => entry.recorded_on !== recorded_on),
      { metric: 'weight_kg' as const, recorded_on, value: Number(args.p_value) },
    ].sort((a, b) => a.recorded_on.localeCompare(b.recorded_on));
    return world.body;
  },
  delete_my_body_metric: (world, args) => {
    world.body.entries = world.body.entries.filter(
      (entry) => entry.recorded_on !== args.p_recorded_on,
    );
    return world.body;
  },
};

/** Questionnaires que la barre de la maquette peut ouvrir à la demande. */
export const DEMO_QUESTIONNAIRES = {
  J0: { milestone: 'J0', kind: 'initial', study_day: 0 },
  J14: { milestone: 'J14', kind: 'mid', study_day: 14 },
  J28: { milestone: 'J28', kind: 'final', study_day: 28 },
  J42: { milestone: 'J42', kind: 'followup', study_day: 42 },
  pause: { milestone: 'pause', kind: 'pause', study_day: 24 },
} as const;
export type DemoQuestionnaire = keyof typeof DEMO_QUESTIONNAIRES;

export function openQuestionnaire(world: World, key: DemoQuestionnaire): void {
  const due = { ...DEMO_QUESTIONNAIRES[key] };
  const milestone = key === 'pause' ? `E-${addDays(today(), -15)}` : due.milestone;
  world.study.participant ??= {
    participant_code: 'P42',
    enrolled_at: parisInstant(addDays(monday(today()), -22), '18:00'),
    withdrawn_at: null,
    choice: null,
    choice_at: null,
  };
  world.study.participant.withdrawn_at = null;
  world.study.due = { ...due, milestone };
  world.study.deferred = world.study.deferred.filter((item) => item !== milestone);
  world.study.completed = world.study.completed.filter((row) => row.milestone !== milestone);
}
