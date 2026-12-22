import { z } from 'zod';
import { dayMomentLabel, dayMomentSchema, type DayMoment } from '@myrte/domain';
import type { Routine, RoutineSlot, SessionCompany, WeekContract } from '@myrte/database';
import { hourLabel } from '../lib/format-planned';
import { distanceText, kmToMeters, metersToKm } from '../lib/distance';

export const WEEKDAYS = [
  { id: 1, short: 'Lun', label: 'Lundi' },
  { id: 2, short: 'Mar', label: 'Mardi' },
  { id: 3, short: 'Mer', label: 'Mercredi' },
  { id: 4, short: 'Jeu', label: 'Jeudi' },
  { id: 5, short: 'Ven', label: 'Vendredi' },
  { id: 6, short: 'Sam', label: 'Samedi' },
  { id: 7, short: 'Dim', label: 'Dimanche' },
] as const;

export const MAX_SLOTS = 14;

/** Le sport d'un créneau ; sa clé, absente d'un sport créé, donne les étiquettes proposées. */
export const routineActivitiesSchema = z
  .array(
    z.object({
      id: z.string().uuid(),
      label: z.string().min(1).max(200),
      canonical_key: z.string().nullish(),
    }),
  )
  .max(500);
export type RoutineActivity = z.infer<typeof routineActivitiesSchema>[number];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isDay = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const nullable = (value: unknown, type: 'string' | 'number') =>
  value === null || typeof value === type;

function isSlot(value: unknown): value is RoutineSlot {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.activity_type_id === 'string' &&
    typeof value.activity_label === 'string' &&
    (value.weekday === null || WEEKDAYS.some((day) => day.id === value.weekday)) &&
    (value.moment === null || dayMomentSchema.safeParse(value.moment).success) &&
    nullable(value.fixed_time, 'string') &&
    nullable(value.planned_duration_minutes, 'number') &&
    nullable(value.planned_distance_meters, 'number') &&
    [null, 'solo', 'duo', 'group'].includes(value.company as string | null) &&
    nullable(value.plan_b_description, 'string')
  );
}

/** Une réponse mal formée est une erreur, jamais une semaine-type vide. */
export function requireRoutine(value: unknown): Routine {
  if (
    !isRecord(value) ||
    !isDay(value.starts_on) ||
    !Array.isArray(value.slots) ||
    !value.slots.every(isSlot)
  )
    throw new Error('routine_read_unconfirmed');
  return value as unknown as Routine;
}

export function requireWeekContract(value: unknown): WeekContract {
  if (
    !isRecord(value) ||
    !isDay(value.week_start) ||
    typeof value.locked !== 'boolean' ||
    typeof value.planned_count !== 'number' ||
    typeof value.paused !== 'boolean' ||
    !nullable(value.target_count, 'number') ||
    typeof value.has_routine !== 'boolean'
  )
    throw new Error('week_contract_unconfirmed');
  return value as unknown as WeekContract;
}

/** « Mercredi, après le travail », « Samedi, 19 h » ou « Jour libre ». */
export function slotWhen(slot: Pick<RoutineSlot, 'weekday' | 'moment' | 'fixed_time'>): string {
  const day = WEEKDAYS.find((item) => item.id === slot.weekday)?.label;
  if (!day) return 'Jour libre';
  const when = hourLabel(slot.fixed_time) || dayMomentLabel(slot.moment).toLowerCase();
  return when ? `${day}, ${when}` : day;
}

export function slotMeasures(slot: RoutineSlot): string {
  return [
    slot.planned_duration_minutes ? `${slot.planned_duration_minutes} min` : '',
    slot.planned_distance_meters
      ? distanceText(slot.planned_distance_meters, slot.activity_label)
      : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

export type SlotDraft = {
  id: string;
  activityTypeId: string;
  /** `null` : pas encore choisi. `'free'` : le jour change selon la semaine. */
  day: number | 'free' | null;
  /** `'time'` : une heure précise. */
  when: DayMoment | 'time' | null;
  time: string;
  duration: string;
  distance: string;
  company: SessionCompany | null;
  planB: string;
};

export const newSlotDraft = (activityTypeId = ''): SlotDraft => ({
  id: crypto.randomUUID(),
  activityTypeId,
  day: null,
  when: null,
  time: '',
  duration: '',
  distance: '',
  company: null,
  planB: '',
});

export const draftFromSlot = (slot: RoutineSlot): SlotDraft => ({
  id: slot.id,
  activityTypeId: slot.activity_type_id,
  day: slot.weekday ?? 'free',
  when: slot.fixed_time ? 'time' : slot.moment,
  time: slot.fixed_time ?? '',
  duration: slot.planned_duration_minutes ? String(slot.planned_duration_minutes) : '',
  distance: metersToKm(slot.planned_distance_meters),
  company: slot.company,
  planB: slot.plan_b_description ?? '',
});

type ReadSlot =
  { slot: Omit<RoutineSlot, 'activity_label'>; error: null } | { slot: null; error: string };

export function readSlotDraft(draft: SlotDraft): ReadSlot {
  const no = (error: string): ReadSlot => ({ slot: null, error });
  if (!draft.activityTypeId) return no('Choisissez une activité.');
  if (draft.day === null) return no('Choisissez un jour, ou « Selon la semaine ».');
  const dated = draft.day !== 'free';
  if (dated && draft.when === 'time' && !draft.time) return no('Indiquez l’heure.');
  const duration = draft.duration.trim() ? Number(draft.duration) : null;
  if (duration !== null && !(Number.isInteger(duration) && duration >= 1 && duration <= 10080))
    return no('Indiquez une durée en minutes, par exemple 45.');
  const distance = kmToMeters(draft.distance);
  if (distance === undefined) return no('Indiquez une distance en kilomètres, par exemple 7,5.');
  return {
    error: null,
    slot: {
      id: draft.id,
      activity_type_id: draft.activityTypeId,
      weekday: draft.day === 'free' ? null : draft.day,
      moment: dated && draft.when !== 'time' ? draft.when : null,
      fixed_time: dated && draft.when === 'time' ? draft.time : null,
      planned_duration_minutes: duration,
      planned_distance_meters: distance,
      company: draft.company,
      plan_b_description: draft.planB.trim() || null,
    },
  };
}
