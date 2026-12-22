/** Étiquettes et dénivelé des séances et des créneaux : les règles de la migration 0152. */
import { labelGroupOf, labelsOf } from '@myrte/domain';
import type { SessionDetailsInput } from '@myrte/database';
import { addDays, monday, parisDay, today } from './dates';
import { invalid, list, missing, numberOrNull, text, type Args, type Handler } from './rpc';
import type { SessionRow, World } from './world';

const EMPTY: SessionDetailsInput = {
  label_keys: [],
  custom_tag_ids: [],
  elevation_gain_meters: null,
  elevation_loss_meters: null,
};
const sportOf = (row: SessionRow) => row.actual_activity_type_id ?? row.activity_type_id;
const groupOf = (world: World, activityId: string) =>
  labelGroupOf(world.activities.find((row) => row.id === activityId)?.canonical_key);

function read(world: World, activityId: string, args: Args): SessionDetailsInput {
  const label_keys = list(args.p_label_keys).map(String);
  const custom_tag_ids = list(args.p_custom_tag_ids).map(String);
  const offered = labelsOf(groupOf(world, activityId));
  if (!label_keys.every((key) => offered.some((label) => label.key === key)))
    throw invalid('label_not_available');
  if (!custom_tag_ids.every((id) => world.tags.some((tag) => tag.id === id)))
    throw missing('custom_tag');
  return {
    label_keys,
    custom_tag_ids,
    elevation_gain_meters: numberOrNull(args.p_elevation_gain_meters),
    elevation_loss_meters: numberOrNull(args.p_elevation_loss_meters),
  };
}

function own(world: World, args: Args): SessionRow {
  const row = world.sessions.find((item) => item.id === text(args.p_session_id));
  if (!row) throw missing('session');
  return row;
}
function answer(world: World, row: SessionRow) {
  const { from_routine: _, ...details } = world.session_details[row.id] ?? {
    ...EMPTY,
    from_routine: false,
  };
  const group = groupOf(world, sportOf(row));
  return {
    session_id: row.id,
    label_group: group,
    ...details,
    label_keys: details.label_keys.filter((key) =>
      labelsOf(group).some((label) => label.key === key),
    ),
  };
}

/** Qui voit une séance : les règles de la migration 0156. */
function visibility(world: World, row: SessionRow) {
  const key = row.result_status ? 'completed_activity' : 'planned_activity';
  const shared = (audience: string) =>
    world.sharing.some(
      (preset) => preset.audience === audience && preset.permission_key === key && preset.allowed,
    );
  return {
    session_id: row.id,
    level: world.session_visibility[row.id] ?? null,
    usual: shared('friend') ? 'friends' : shared('close_friend') ? 'close_friends' : 'private',
  };
}

export const labelHandlers: Record<string, Handler> = {
  get_my_session_visibility: (world, args) => visibility(world, own(world, args)),
  set_my_session_visibility: (world, args) => {
    const row = own(world, args);
    if (args.p_level === null || args.p_level === undefined)
      delete world.session_visibility[row.id];
    else {
      const level = text(args.p_level);
      if (level !== 'private' && level !== 'close_friends' && level !== 'friends')
        throw invalid('session_visibility');
      world.session_visibility[row.id] = level;
    }
    return visibility(world, row);
  },
  get_session_details: (world, args) => answer(world, own(world, args)),
  set_session_details: (world, args) => {
    const row = own(world, args);
    world.session_details[row.id] = { ...read(world, sportOf(row), args), from_routine: false };
    return answer(world, row);
  },

  get_my_routine_details: (world) =>
    Object.entries(world.slot_details).map(([slot_id, row]) => ({ slot_id, ...row })),
  set_my_routine_slot_details: (world, args) => {
    const slot = world.routine.find((row) => row.id === text(args.p_slot_id));
    if (!slot) throw missing('slot');
    const details = read(world, slot.activity_type_id, args);
    world.slot_details[slot.id] = details;
    for (const link of world.routine_weeks) {
      const row = world.sessions.find((item) => item.id === link.session_id);
      if (link.slot_id !== slot.id || !row || row.result_status !== null) continue;
      if (world.session_details[row.id]?.from_routine ?? true)
        world.session_details[row.id] = { ...details, from_routine: true };
    }
  },

  get_my_bilan_elevation: (world) => {
    const since = addDays(monday(today()), -21);
    const totals = new Map<string, { gain: number; loss: number; adapted: number }>();
    for (const row of world.sessions) {
      const details = world.session_details[row.id];
      const day = row.actual_started_at ? parisDay(new Date(row.actual_started_at)) : null;
      if (!details || !row.result_status?.startsWith('completed') || !day || day < since) continue;
      if (details.elevation_gain_meters === null && details.elevation_loss_meters === null)
        continue;
      const label = world.activities.find((item) => item.id === sportOf(row))?.label ?? 'Autre';
      const total = totals.get(label) ?? { gain: 0, loss: 0, adapted: 0 };
      total.gain += details.elevation_gain_meters ?? 0;
      total.loss += details.elevation_loss_meters ?? 0;
      if (row.result_status === 'completed_adapted')
        total.adapted += details.elevation_gain_meters ?? 0;
      totals.set(label, total);
    }
    return [...totals].map(([activity_label, { gain, loss, adapted }]) => ({
      activity_label,
      gain_meters: gain,
      loss_meters: loss,
      adapted_gain_meters: adapted,
    }));
  },
};
