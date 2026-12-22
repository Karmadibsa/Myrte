import type { Routine, RoutineSlot } from '@myrte/database';
import { distanceText } from '../lib/distance';
import { WEEKDAYS } from './routine';

/** Ce qu'il faut savoir d'une séance pour la relier à son créneau. */
export type DoneSession = {
  activityTypeId: string;
  plannedDate: string | null;
  plannedMinutes: number | null;
  plannedMeters: number | null;
  actualMinutes: number | null;
  actualMeters: number | null;
};

export type KeepMore = { slot: RoutineSlot; next: RoutineSlot; habit: string; label: string };

const isoWeekday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay() || 7;
const more = (actual: number | null, planned: number | null) =>
  planned !== null && actual !== null && actual > planned ? actual : planned;

/**
 * Après « J'ai fait plus » : le créneau à mettre à jour, ou `null`. La séance doit être restée
 * aux mesures prévues par la semaine-type, et un seul créneau doit lui correspondre : sinon
 * Myrte ne propose rien plutôt que de modifier la mauvaise habitude.
 */
export function keepMoreOf(routine: Routine, done: DoneSession): KeepMore | null {
  const matches = routine.slots.filter(
    (slot) =>
      slot.activity_type_id === done.activityTypeId &&
      slot.planned_duration_minutes === done.plannedMinutes &&
      slot.planned_distance_meters === done.plannedMeters,
  );
  // Une séance déplacée garde son créneau : le jour ne sert qu'à départager deux créneaux égaux.
  const sameDay = matches.filter(
    (slot) => done.plannedDate !== null && slot.weekday === isoWeekday(done.plannedDate),
  );
  const [slot, ...others] = matches.length > 1 ? sameDay : matches;
  if (!slot || others.length > 0) return null;
  const minutes = more(done.actualMinutes, done.plannedMinutes);
  const meters = more(done.actualMeters, done.plannedMeters);
  const label = [
    minutes !== done.plannedMinutes ? `${minutes} min` : '',
    meters !== null && meters !== done.plannedMeters
      ? distanceText(meters, slot.activity_label)
      : '',
  ]
    .filter(Boolean)
    .join(' et ');
  if (!label) return null;
  const day = WEEKDAYS.find((item) => item.id === slot.weekday)?.label.toLowerCase();
  return {
    slot,
    next: { ...slot, planned_duration_minutes: minutes, planned_distance_meters: meters },
    habit: day ? `${slot.activity_label} du ${day}` : slot.activity_label,
    label,
  };
}
