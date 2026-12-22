/** Semaine-Type, séance préparée et semaine en pause (migration 0143). */
import type { RoutineSlot } from '@myrte/database';
import { dayMomentSchema } from '@myrte/domain';
import { addDays, monday, parisDay, today } from './dates';
import { blankSession, sessionHandlers } from './handlers-sessions';
import {
  invalid,
  missing,
  newId,
  numberOrNull,
  text,
  textOrNull,
  touch,
  type Args,
  type Handler,
} from './rpc';
import type { Outing, SessionRow, World } from './world';

const weekOf = (row: SessionRow) =>
  row.origin === 'planned'
    ? (row.planned_week_start ?? (row.planned_date ? monday(row.planned_date) : null))
    : null;
const plannedIn = (world: World, week: string) =>
  world.sessions.filter((row) => weekOf(row) === week).length;

/** La semaine suivante, ou celle en cours pendant la semaine d'inscription. */
function firstWeek(world: World): string {
  const current = monday(today());
  const joined = world.profile ? monday(parisDay(new Date(world.profile.created_at))) : null;
  return joined === current ? current : addDays(current, 7);
}

function fill(world: World): void {
  const last = addDays(monday(today()), 14);
  for (let week = firstWeek(world); week <= last; week = addDays(week, 7))
    for (const slot of world.routine) {
      const date = slot.weekday === null ? null : addDays(week, slot.weekday - 1);
      const known = world.routine_weeks.some(
        (row) => row.slot_id === slot.id && row.week_start === week,
      );
      if (known || (date !== null && date < today())) continue;
      const row: SessionRow = {
        ...blankSession(world, slot.activity_type_id, null),
        origin: 'planned',
        planning_precision: date === null ? 'week' : slot.fixed_time ? 'datetime' : 'date',
        planned_date: date,
        planned_time: slot.fixed_time ? `${slot.fixed_time}:00` : null,
        planned_moment: slot.moment,
        planned_week_start: date === null ? week : null,
        planned_duration_minutes: slot.planned_duration_minutes,
        planned_distance_meters: slot.planned_distance_meters,
        current_planning_state: date === null ? 'to_place' : 'scheduled',
        plan_b_description: slot.plan_b_description,
        company: slot.company,
      };
      world.sessions.push(row);
      const details = world.slot_details[slot.id];
      if (details) world.session_details[row.id] = { ...details, from_routine: true };
      world.routine_weeks.push({
        slot_id: slot.id,
        week_start: week,
        session_id: row.id,
        session_updated_at: row.updated_at,
      });
    }
}

/** Retire les séances à venir du créneau que la personne n'a pas touchées. */
function release(world: World, slotId: string): void {
  const from = firstWeek(world);
  const untouched = world.routine_weeks.filter(
    (link) =>
      link.slot_id === slotId &&
      link.week_start >= from &&
      world.sessions.some(
        (row) =>
          row.id === link.session_id &&
          row.result_status === null &&
          row.updated_at === link.session_updated_at,
      ),
  );
  world.routine_weeks = world.routine_weeks.filter((link) => !untouched.includes(link));
  world.sessions = world.sessions.filter(
    (row) => !untouched.some((link) => link.session_id === row.id),
  );
}

const momentOrNull = (value: unknown) => {
  if (!textOrNull(value)) return null;
  const parsed = dayMomentSchema.safeParse(value);
  if (!parsed.success) throw invalid('invalid_moment');
  return parsed.data;
};

function prepare(row: SessionRow, args: Args): SessionRow {
  row.planned_moment =
    row.planning_precision === 'date' ? momentOrNull(args.p_planned_moment) : null;
  row.plan_b_description = textOrNull(args.p_plan_b_description);
  return row;
}

export const routineHandlers: Record<string, Handler> = {
  get_my_routine: (world) => ({
    starts_on: firstWeek(world),
    slots: [...world.routine].sort(
      (a, b) =>
        (a.weekday ?? 9) - (b.weekday ?? 9) ||
        (a.fixed_time ?? '99').localeCompare(b.fixed_time ?? '99'),
    ),
  }),

  save_my_routine_slot: (world, args) => {
    const activity = world.activities.find((row) => row.id === args.p_activity_type_id);
    if (!activity || activity.hidden_at) throw invalid('activity_type_not_available');
    const slot: RoutineSlot = {
      id: text(args.p_id),
      activity_type_id: activity.id,
      activity_label: activity.label,
      weekday: numberOrNull(args.p_weekday),
      moment: momentOrNull(args.p_moment),
      fixed_time: textOrNull(args.p_fixed_time)?.slice(0, 5) ?? null,
      planned_duration_minutes: numberOrNull(args.p_planned_duration_minutes),
      planned_distance_meters: numberOrNull(args.p_planned_distance_meters),
      company: textOrNull(args.p_company) as RoutineSlot['company'],
      plan_b_description: textOrNull(args.p_plan_b_description),
    };
    if ((slot.moment && slot.fixed_time) || (!slot.weekday && (slot.moment || slot.fixed_time)))
      throw invalid('routine_slots_when');
    const index = world.routine.findIndex((row) => row.id === slot.id);
    if (index < 0) {
      if (world.routine.length >= 14) throw invalid('routine_slot_limit_reached');
      world.routine.push(slot);
    } else if (JSON.stringify(world.routine[index]) !== JSON.stringify(slot)) {
      world.routine[index] = slot;
      release(world, slot.id);
    }
    fill(world);
    return slot;
  },

  delete_my_routine_slot: (world, args) => {
    const slot = world.routine.find((row) => row.id === args.p_id);
    if (!slot) throw missing('slot');
    release(world, slot.id);
    world.routine = world.routine.filter((row) => row !== slot);
    world.routine_weeks = world.routine_weeks.filter((row) => row.slot_id !== slot.id);
  },

  create_prepared_session: (world, args) => {
    const known = world.sessions.length;
    const row = sessionHandlers.create_planned_session!(world, args) as SessionRow;
    return world.sessions.length > known ? prepare(row, args) : row;
  },

  update_prepared_session: (world, args) => {
    const row = prepare(sessionHandlers.update_planned_session!(world, args) as SessionRow, args);
    touch(row);
    return row;
  },

  get_my_week_contract: (world, args) => {
    const week = text(args.p_week_start);
    fill(world);
    const choice = world.week_choices.find((row) => row.week_start === week);
    return {
      week_start: week,
      locked: week < monday(today()),
      planned_count: plannedIn(world, week),
      paused: choice?.paused ?? false,
      target_count: choice?.paused ? null : (choice?.target_count ?? null),
      has_routine: world.routine.length > 0,
    };
  },

  set_my_week_pause: (world, args) => {
    const week = text(args.p_week_start);
    if (week < monday(today())) throw invalid('past_week_locked');
    const paused = args.p_paused === true;
    const target_count = numberOrNull(args.p_target_count);
    world.week_choices = world.week_choices.filter((row) => row.week_start !== week);
    if (paused || target_count !== null)
      world.week_choices.push({ week_start: week, paused, target_count });
    return { user_id: world.user_id, week_start: week, paused };
  },
};

/** « Je participe » : la sortie devient un créneau à heure fixe, comme sur le serveur (0150). */
export function planOuting(world: World, outing: Outing): boolean {
  const time = outing.start_time.slice(0, 5);
  const same = (slot: RoutineSlot) =>
    slot.activity_type_id === outing.activity_type_id &&
    slot.weekday === outing.weekday &&
    slot.fixed_time === time;
  if (world.routine.some(same)) return true;
  const activity = world.activities.find((row) => row.id === outing.activity_type_id);
  if (!activity || activity.hidden_at || world.routine.length >= 14) return false;
  const slot: RoutineSlot = {
    id: newId(),
    activity_type_id: activity.id,
    activity_label: activity.label,
    weekday: outing.weekday,
    moment: null,
    fixed_time: time,
    planned_duration_minutes: outing.duration_minutes,
    planned_distance_meters: outing.route_km ? Math.round(outing.route_km * 1000) : null,
    company: null,
    plan_b_description: null,
  };
  world.routine.push(slot);
  outing.slot_id = slot.id;
  fill(world);
  return true;
}

export function unplanOuting(world: World, outing: Outing): void {
  const slot = world.routine.find((row) => row.id === outing.slot_id);
  outing.slot_id = null;
  if (!slot) return;
  // Une autre sortie au même moment reprend le créneau.
  const other = world.outings.find(
    (row) =>
      row !== outing &&
      row.joined &&
      !row.cancelled &&
      row.activity_type_id === outing.activity_type_id &&
      row.weekday === outing.weekday &&
      row.start_time.slice(0, 5) === outing.start_time.slice(0, 5),
  );
  if (other) {
    other.slot_id = slot.id;
    return;
  }
  // Un créneau modifié par la personne est devenu le sien.
  if (
    slot.activity_type_id !== outing.activity_type_id ||
    slot.weekday !== outing.weekday ||
    slot.fixed_time !== outing.start_time.slice(0, 5) ||
    slot.planned_duration_minutes !== outing.duration_minutes ||
    slot.company !== null ||
    slot.plan_b_description !== null
  )
    return;
  release(world, slot.id);
  world.routine = world.routine.filter((row) => row !== slot);
}
