/** Séances, bilans, tendances et objectifs. */
import { isDoneResult } from '@myrte/domain';
import type { GoalRow } from '@myrte/database';
import { reasonCatalog } from './catalog';
import { addDays, isoWeekday, monday, nowIso, parisDay, parisInstant, today } from './dates';
import {
  clock,
  conflict,
  invalid,
  list,
  missing,
  newId,
  numberOrNull,
  text,
  textOrNull,
  touch,
  type Args,
  type Handler,
} from './rpc';
import type { Move, SessionRow, World } from './world';

const activity = (world: World, id: string | null) => world.activities.find((row) => row.id === id);
const activityLabel = (world: World, id: string | null) => activity(world, id)?.label ?? null;
const reasonLabel = (id: number) => reasonCatalog.find((row) => row.id === id)?.label_fr ?? '';

function session(world: World, id: unknown): SessionRow {
  const row = world.sessions.find((item) => item.id === id);
  if (!row) throw missing('session');
  return row;
}
/** Une séance prévue, sans résultat, et inchangée depuis que l'écran l'a lue. */
function pending(world: World, args: Args): SessionRow {
  const row = world.sessions.find((item) => item.id === args.p_session_id);
  if (
    !row ||
    row.origin !== 'planned' ||
    row.result_status !== null ||
    Date.parse(row.updated_at) !== Date.parse(String(args.p_expected_updated_at))
  )
    throw conflict();
  return row;
}
function requireActivity(world: World, id: unknown): string {
  const row = activity(world, text(id));
  if (!row || row.hidden_at) throw invalid('activity_type_not_available');
  return row.id;
}

const displayDate = (row: SessionRow): string =>
  row.actual_started_at
    ? parisDay(new Date(row.actual_started_at))
    : (row.planned_date ??
      row.planned_week_start ??
      parisDay(new Date(row.result_recorded_at ?? row.created_at)));

const wasMoved = (world: World, id: string) => world.moves.some((move) => move.session_id === id);

function schedule(args: Args, prefix: 'planned' | 'new') {
  const precision = text(
    prefix === 'new' ? args.p_new_precision : args.p_planning_precision,
  ) as NonNullable<SessionRow['planning_precision']>;
  const week = textOrNull(args[prefix === 'new' ? 'p_new_week_start' : 'p_planned_week_start']);
  if (precision === 'week' && (!week || isoWeekday(week) !== 1))
    throw invalid('week_start_must_be_monday');
  return {
    planning_precision: precision,
    planned_date: textOrNull(args[prefix === 'new' ? 'p_new_date' : 'p_planned_date']),
    planned_time: clock(args[prefix === 'new' ? 'p_new_time' : 'p_planned_time']),
    planned_week_start: week,
    current_planning_state: precision === 'week' ? ('to_place' as const) : ('scheduled' as const),
  };
}
function move(world: World, row: SessionRow, next: ReturnType<typeof schedule>): void {
  const event_type: Move['event_type'] =
    row.planning_precision === 'week' && next.planning_precision !== 'week'
      ? 'scheduled_from_unscheduled'
      : row.planning_precision !== 'week' && next.planning_precision === 'week'
        ? 'moved_to_unscheduled'
        : 'rescheduled';
  Object.assign(row, next);
  if (next.planning_precision !== 'date') row.planned_moment = null;
  world.moves.push({ session_id: row.id, event_type });
}

export function blankSession(world: World, activityTypeId: string, clientRequestId: string | null) {
  const now = nowIso();
  return {
    id: newId(),
    user_id: world.user_id,
    activity_type_id: activityTypeId,
    planning_precision: null,
    planned_date: null,
    planned_time: null,
    planned_moment: null,
    planned_week_start: null,
    planned_duration_minutes: null,
    planned_distance_meters: null,
    intention_note: null,
    result_status: null,
    actual_started_at: null,
    actual_duration_minutes: null,
    actual_distance_meters: null,
    actual_activity_type_id: null,
    result_recorded_at: null,
    created_at: now,
    updated_at: now,
    client_request_id: clientRequestId,
    result_client_request_id: null,
    plan_b_description: null,
    used_plan_b: false,
    day_conditions: [],
    counterfactual_saved: false,
    counterfactual_answer: null,
    company: null,
  } satisfies Partial<SessionRow>;
}

const planBView = (row: SessionRow) => ({
  id: row.id,
  plan_b_description: row.plan_b_description,
  used_plan_b: row.used_plan_b,
  day_conditions: row.day_conditions,
  counterfactual_saved: row.counterfactual_saved,
  counterfactual_answer: row.counterfactual_answer,
  result_status: row.result_status,
});

function goal(world: World, id: unknown): GoalRow {
  const row = world.goals.find((item) => item.id === id);
  if (!row) throw missing('goal');
  return row;
}
export function recordGoalValue(world: World, id: unknown, value: number): GoalRow {
  const row = goal(world, id);
  const entry = row.entries.find((item) => item.recorded_on === today());
  if (entry) entry.value = value;
  else row.entries.push({ value, recorded_on: today() });
  row.start_value ??= value;
  row.current_value = value;
  return row;
}
const assertGoalRoom = (world: World, except?: string) => {
  if (world.goals.filter((row) => row.status === 'active' && row.id !== except).length >= 6)
    throw invalid('goal_limit_reached');
};

const ADAPTATIONS: Array<[arg: string, label: string]> = [
  ['p_changed_duration', 'Durée'],
  ['p_changed_distance', 'Distance'],
  ['p_changed_activity', 'Activité'],
  ['p_changed_timing', 'Moment'],
  ['p_changed_perceived_intensity', 'Intensité ressentie'],
  ['p_changed_other', 'Autre'],
];

export const sessionHandlers: Record<string, Handler> = {
  get_home_summary: (world) => {
    const now = today();
    const open = world.sessions.filter(
      (row) => row.origin === 'planned' && row.result_status === null,
    );
    const view = (row: SessionRow) => ({
      id: row.id,
      activity_type_id: row.activity_type_id,
      activity_label: activityLabel(world, row.activity_type_id),
      planned_date: row.planned_date,
      planned_time: row.planned_time,
      planned_moment: row.planned_moment,
      planned_week_start: row.planned_week_start,
      planning_precision: row.planning_precision,
      plan_b_description: row.plan_b_description,
    });
    const key = (row: SessionRow) =>
      `${row.planned_date ?? row.planned_week_start}${row.planned_time ?? '99'}`;
    const trend = world.trends.find((row) => row.status === 'new');
    return {
      today: now,
      planned_next: open
        .filter((row) => {
          const day = row.planned_date ?? row.planned_week_start!;
          return day >= now && day <= addDays(now, 7);
        })
        .sort((a, b) => key(a).localeCompare(key(b)))
        .map(view),
      pending_results: open
        .filter((row) => row.planned_date !== null && row.planned_date < now)
        .sort((a, b) => key(a).localeCompare(key(b)))
        .map(view),
      weekly_review_completed: world.reviews.some((row) => row.week_start === monday(now)),
      latest_new_trend: trend
        ? {
            id: trend.id,
            title: trend.title,
            statement: trend.statement,
            numerator: trend.numerator,
            denominator: trend.denominator,
          }
        : null,
      study_actions: [],
    };
  },

  get_week_sessions: (world, args) => {
    const start = text(args.p_week_start);
    if (isoWeekday(start) !== 1) throw invalid('week_start_must_be_monday');
    const end = addDays(start, 7);
    const from = parisInstant(start, '00:00');
    const to = parisInstant(end, '00:00');
    const inWeek = (day: string | null) => day !== null && day >= start && day < end;
    return world.sessions
      .filter((row) =>
        row.origin === 'planned'
          ? inWeek(row.planned_date) ||
            (row.planning_precision === 'week' && row.planned_week_start === start)
          : row.actual_started_at !== null &&
            Date.parse(row.actual_started_at) >= Date.parse(from) &&
            Date.parse(row.actual_started_at) < Date.parse(to),
      )
      .sort((a, b) =>
        `${displayDate(a)}${a.planned_time ?? '99'}`.localeCompare(
          `${displayDate(b)}${b.planned_time ?? '99'}`,
        ),
      );
  },

  get_my_session_history: (world, args) =>
    world.sessions
      .filter((row) => row.result_status !== null)
      .sort((a, b) => (b.result_recorded_at ?? '').localeCompare(a.result_recorded_at ?? ''))
      .slice(0, Number(args.p_limit ?? 50))
      .map((row) => ({
        session_id: row.id,
        activity_label: activityLabel(world, row.actual_activity_type_id ?? row.activity_type_id),
        origin: row.origin,
        result_status: row.result_status,
        display_date: displayDate(row),
        duration_minutes: row.actual_duration_minutes,
        distance_meters: row.actual_distance_meters,
        feeling_score: world.feelings[row.id] ?? null,
        was_moved: wasMoved(world, row.id),
        reason_labels: world.reasons
          .filter((reason) => reason.session_id === row.id)
          .map((reason) => reasonLabel(reason.reason_id)),
        result_recorded_at: row.result_recorded_at,
        company: row.company,
        used_plan_b: row.used_plan_b,
      })),

  get_my_session_detail: (world, args) => {
    const row = session(world, args.p_session_id);
    const reasons = world.reasons.filter((reason) => reason.session_id === row.id);
    const primary = reasons.find((reason) => reason.priority === 'primary');
    const actual = activityLabel(world, row.actual_activity_type_id);
    const planned = activityLabel(world, row.activity_type_id);
    return [
      {
        session_id: row.id,
        activity_label: actual ?? planned,
        planned_activity_label: planned,
        actual_activity_label: actual,
        origin: row.origin,
        result_status: row.result_status,
        display_date: displayDate(row),
        planned_date: row.planned_date,
        planned_time: row.planned_time,
        planned_week_start: row.planned_week_start,
        planned_duration_minutes: row.planned_duration_minutes,
        planned_distance_meters: row.planned_distance_meters,
        actual_duration_minutes: row.actual_duration_minutes,
        actual_distance_meters: row.actual_distance_meters,
        feeling_score: world.feelings[row.id] ?? null,
        was_moved: wasMoved(world, row.id),
        intention_note: row.intention_note,
        primary_reason_label: primary ? reasonLabel(primary.reason_id) : null,
        reason_free_text: primary?.free_text ?? null,
        secondary_reason_labels: reasons
          .filter((reason) => reason.priority === 'secondary')
          .map((reason) => reasonLabel(reason.reason_id)),
        adaptation_labels: world.adaptations[row.id]?.labels ?? [],
        adaptation_other_text: world.adaptations[row.id]?.other_text ?? null,
        result_recorded_at: row.result_recorded_at,
        company: row.company,
      },
    ];
  },

  get_my_session_flow_summary: (world, args) => {
    const days = Number(args.p_days ?? 28);
    const since = addDays(today(), 1 - days);
    const scoped = world.sessions.filter(
      (row) =>
        (row.planned_date ?? (row.actual_started_at ?? row.created_at).slice(0, 10)) >= since,
    );
    const planned = scoped.filter((row) => row.origin === 'planned');
    const rescheduled = (row: SessionRow) =>
      world.moves.some((item) => item.session_id === row.id && item.event_type === 'rescheduled');
    const count = (keep: (row: SessionRow) => boolean) => planned.filter(keep).length;
    const summary = {
      window_days: days,
      planned_total: planned.length,
      spontaneous_total: scoped.length - planned.length,
      as_planned: count((row) => row.result_status === 'completed_as_planned'),
      plus: count((row) => row.result_status === 'completed_plus' && !row.used_plan_b),
      plan_b: count(
        (row) =>
          row.used_plan_b &&
          row.result_status !== 'completed_as_planned' &&
          row.result_status !== 'cancelled' &&
          row.result_status !== 'rest_decision',
      ),
      adapted: count((row) => row.result_status === 'completed_adapted' && !row.used_plan_b),
      rescheduled: count(
        (row) => row.result_status === null && !row.used_plan_b && rescheduled(row),
      ),
      pending: count((row) => row.result_status === null && !row.used_plan_b && !rescheduled(row)),
      rest: count((row) => row.result_status === 'rest_decision'),
      cancelled: count((row) => row.result_status === 'cancelled'),
      saved_counterfactual: scoped.filter((row) => row.counterfactual_saved).length,
    };
    return {
      ...summary,
      completed_total:
        summary.as_planned +
        summary.plus +
        summary.plan_b +
        summary.adapted +
        summary.spontaneous_total,
    };
  },

  create_planned_session: (world, args) => {
    const requestId = textOrNull(args.p_client_request_id);
    const known = requestId && world.sessions.find((row) => row.client_request_id === requestId);
    if (known) return known;
    const row: SessionRow = {
      ...blankSession(world, requireActivity(world, args.p_activity_type_id), requestId),
      origin: 'planned',
      ...schedule(args, 'planned'),
      planned_duration_minutes: numberOrNull(args.p_planned_duration_minutes),
      planned_distance_meters: numberOrNull(args.p_planned_distance_meters),
      intention_note: textOrNull(args.p_intention_note),
    };
    world.sessions.push(row);
    return row;
  },

  create_spontaneous_session_idempotent: (world, args) => {
    const requestId = text(args.p_client_request_id);
    const known = world.sessions.find((row) => row.client_request_id === requestId);
    if (known) return known;
    const activityTypeId = requireActivity(world, args.p_activity_type_id);
    const row: SessionRow = {
      ...blankSession(world, activityTypeId, requestId),
      origin: 'spontaneous',
      current_planning_state: 'none',
      result_status: 'completed_spontaneous',
      actual_activity_type_id: activityTypeId,
      actual_started_at: text(args.p_actual_started_at),
      actual_duration_minutes: numberOrNull(args.p_actual_duration_minutes),
      actual_distance_meters: numberOrNull(args.p_actual_distance_meters),
      result_recorded_at: nowIso(),
    };
    world.sessions.push(row);
    const feeling = numberOrNull(args.p_feeling_score);
    if (feeling !== null) world.feelings[row.id] = feeling;
    return row;
  },

  update_planned_session: (world, args) => {
    const row = pending(world, args);
    const next = schedule(args, 'planned');
    row.activity_type_id = requireActivity(world, args.p_activity_type_id);
    if (
      row.planning_precision !== next.planning_precision ||
      row.planned_date !== next.planned_date ||
      row.planned_time !== next.planned_time ||
      row.planned_week_start !== next.planned_week_start
    )
      move(world, row, next);
    row.planned_duration_minutes = numberOrNull(args.p_planned_duration_minutes);
    row.planned_distance_meters = numberOrNull(args.p_planned_distance_meters);
    row.intention_note = textOrNull(args.p_intention_note);
    touch(row);
    return row;
  },

  reschedule_session: (world, args) => {
    const row = pending(world, args);
    move(world, row, schedule(args, 'new'));
    touch(row);
    return row;
  },

  delete_planned_session: (world, args) => {
    const row = pending(world, args);
    world.sessions = world.sessions.filter((item) => item !== row);
    return row.id;
  },

  set_session_plan_b: (world, args) => {
    const row = session(world, args.p_session_id);
    row.plan_b_description = textOrNull(args.p_plan_b_description);
    touch(row);
    return planBView(row);
  },

  activate_session_plan_b: (world, args) => {
    const row = session(world, args.p_session_id);
    if (row.origin !== 'planned' || row.result_status === 'cancelled')
      throw invalid('session_not_planned');
    row.used_plan_b = true;
    if (Array.isArray(args.p_day_conditions)) row.day_conditions = list(args.p_day_conditions);
    if (args.p_mark_completed) {
      const answer = textOrNull(args.p_counterfactual_answer);
      if (answer) {
        row.counterfactual_answer = answer;
        row.counterfactual_saved = answer === 'cancelled';
      }
      row.result_status = 'completed_adapted';
      row.result_recorded_at ??= nowIso();
    }
    touch(row);
    return planBView(row);
  },

  record_session_result_idempotent: (world, args) => {
    const requestId = text(args.p_client_request_id);
    const known = world.sessions.find((row) => row.result_client_request_id === requestId);
    if (known) return known;
    const row = pending(world, args);
    const status = text(args.p_result_status) as NonNullable<SessionRow['result_status']>;
    const cancelled = !isDoneResult(status);
    const primary = numberOrNull(args.p_primary_reason_id);
    row.result_status = status;
    row.actual_started_at = cancelled ? null : textOrNull(args.p_actual_started_at);
    row.actual_duration_minutes = cancelled ? null : numberOrNull(args.p_actual_duration_minutes);
    row.actual_distance_meters = cancelled ? null : numberOrNull(args.p_actual_distance_meters);
    row.actual_activity_type_id = cancelled
      ? null
      : (textOrNull(args.p_actual_activity_type_id) ?? row.activity_type_id);
    row.day_conditions = list(args.p_day_conditions);
    row.result_recorded_at = nowIso();
    row.result_client_request_id = requestId;
    touch(row);
    if (primary !== null)
      world.reasons.push({
        session_id: row.id,
        reason_id: primary,
        priority: 'primary',
        free_text: textOrNull(args.p_reason_free_text),
      });
    for (const reason of list<number>(args.p_secondary_reason_ids))
      world.reasons.push({
        session_id: row.id,
        reason_id: reason,
        priority: 'secondary',
        free_text: null,
      });
    if (status === 'completed_adapted')
      world.adaptations[row.id] = {
        labels: ADAPTATIONS.filter(([arg]) => args[arg] === true).map(([, label]) => label),
        other_text: textOrNull(args.p_adaptation_other_text),
      };
    const feeling = numberOrNull(args.p_feeling_score);
    if (feeling !== null && !cancelled) world.feelings[row.id] = feeling;
    return row;
  },

  add_my_session_measures: (world, args) => {
    const row = session(world, args.p_session_id);
    const feeling = numberOrNull(args.p_feeling_score);
    row.actual_duration_minutes ??= numberOrNull(args.p_actual_duration_minutes);
    row.actual_distance_meters ??= numberOrNull(args.p_actual_distance_meters);
    if (feeling !== null) world.feelings[row.id] ??= feeling;
    touch(row);
    return null;
  },

  set_my_session_company: (world, args) => {
    const row = session(world, args.p_session_id);
    if (!row.result_status) throw missing('session');
    row.company = text(args.p_company) as SessionRow['company'];
    touch(row);
    return null;
  },

  submit_weekly_review: (world, args) => {
    const week = text(args.p_week_start);
    const known = world.reviews.find((row) => row.week_start === week);
    const expected = textOrNull(args.p_expected_updated_at);
    if (known && known.last_client_request_id === args.p_client_request_id) return known;
    if (known && Date.parse(known.updated_at) !== Date.parse(expected ?? '')) throw conflict();
    const row = known ?? {
      id: newId(),
      user_id: world.user_id,
      week_start: week,
      helped_or_complicated_text: null,
      wants_change: 'unsure' as const,
      last_client_request_id: '',
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    row.helped_or_complicated_text = textOrNull(args.p_helped_or_complicated_text);
    row.wants_change = text(args.p_wants_change) as 'yes' | 'no' | 'unsure';
    row.last_client_request_id = text(args.p_client_request_id);
    if (known) touch(known);
    else world.reviews.unshift(row);
    return row;
  },

  evaluate_trends: () => [],
  get_trend_evidence_details: (world, args) => {
    const trend = world.trends.find((row) => row.id === args.p_trend_id);
    if (!trend) throw missing('trend');
    return world.reasons
      .filter((row) => row.priority === 'primary' && row.reason_id === trend.reason_id)
      .map((reason) => {
        const row = session(world, reason.session_id);
        return {
          evidence_id: `${trend.id}:${row.id}`,
          evidence_type: 'primary_reason',
          session_id: row.id,
          activity_label: activityLabel(world, row.actual_activity_type_id ?? row.activity_type_id),
          session_date: displayDate(row),
          planning_event_type: null,
          reason_label: reasonLabel(reason.reason_id),
        };
      });
  },
  set_trend_status: (world, args) => {
    const trend = world.trends.find((row) => row.id === args.p_trend_id);
    if (!trend) throw missing('trend');
    trend.status = text(args.p_status);
    return trend;
  },

  get_my_goals: (world) => world.goals,
  create_my_goal: (world, args) => {
    assertGoalRoom(world);
    const row: GoalRow = {
      id: newId(),
      category: text(args.p_category) as GoalRow['category'],
      title: text(args.p_title),
      unit: textOrNull(args.p_unit),
      start_value: null,
      current_value: null,
      target_value: numberOrNull(args.p_target_value),
      deadline_mode: text(args.p_deadline_mode) as GoalRow['deadline_mode'],
      flexible_period: textOrNull(args.p_flexible_period) as GoalRow['flexible_period'],
      due_on: textOrNull(args.p_due_on),
      status: 'active',
      visibility: 'private',
      created_at: nowIso(),
      entries: [],
    };
    world.goals.push(row);
    const current = numberOrNull(args.p_current_value);
    return current === null ? row : recordGoalValue(world, row.id, current);
  },
  update_my_goal: (world, args) => {
    const row = goal(world, args.p_goal_id);
    const [title, unit] = [text(args.p_title), textOrNull(args.p_unit)];
    if (row.entries.length > 0 && (title !== row.title || unit !== row.unit))
      throw invalid('goal_wording_locked');
    Object.assign(row, {
      title,
      unit,
      target_value: numberOrNull(args.p_target_value),
      deadline_mode: text(args.p_deadline_mode),
      flexible_period: textOrNull(args.p_flexible_period),
      due_on: textOrNull(args.p_due_on),
      visibility: text(args.p_visibility),
    });
    return row;
  },
  get_friend_goals: (world, args) => {
    const person = world.people.find((row) => row.user_id === args.p_owner_user_id);
    return person?.status === 'accepted' ? (person.goals ?? []) : [];
  },
  record_my_goal_progress: (world, args) =>
    recordGoalValue(world, args.p_goal_id, Number(args.p_value)),
  set_my_goal_status: (world, args) => {
    const row = goal(world, args.p_goal_id);
    if (args.p_status === 'active') assertGoalRoom(world, row.id);
    row.status = text(args.p_status) as GoalRow['status'];
    return row;
  },
  delete_my_goal: (world, args) => {
    const row = goal(world, args.p_goal_id);
    world.goals = world.goals.filter((item) => item !== row);
    return { deleted_id: row.id };
  },
};
