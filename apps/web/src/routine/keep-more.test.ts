import { describe, expect, it } from 'vitest';
import type { RoutineSlot } from '@myrte/database';
import { keepMoreOf, type DoneSession } from './keep-more';

const slot = (patch: Partial<RoutineSlot> = {}): RoutineSlot => ({
  id: 's1',
  activity_type_id: 'run',
  activity_label: 'Course',
  weekday: 2,
  moment: 'after_work',
  fixed_time: null,
  planned_duration_minutes: 45,
  planned_distance_meters: 6000,
  company: null,
  plan_b_description: 'Marche',
  ...patch,
});
const routine = (...slots: RoutineSlot[]) => ({ starts_on: '2026-12-07', slots });
const done: DoneSession = {
  activityTypeId: 'run',
  plannedDate: '2026-12-22',
  plannedMinutes: 45,
  plannedMeters: 6000,
  actualMinutes: 40,
  actualMeters: 8000,
};

describe('mettre à jour la semaine-type après « J’ai fait plus »', () => {
  it('propose seulement la mesure dépassée et garde le reste du créneau', () => {
    const keep = keepMoreOf(routine(slot()), done)!;
    expect(keep.label).toBe('8\u00a0km');
    expect(keep.habit).toBe('Course du mardi');
    expect(keep.next).toEqual(slot({ planned_distance_meters: 8000 }));
  });

  it('ne propose rien sans créneau correspondant ou s’il reste un doute', () => {
    expect(keepMoreOf(routine(), done)).toBeNull();
    expect(keepMoreOf(routine(slot({ planned_duration_minutes: 50 })), done)).toBeNull();
    expect(keepMoreOf(routine(slot(), slot({ id: 's2' })), done)).toBeNull();
  });

  it('retrouve le créneau d’une séance déplacée, et départage deux créneaux égaux par le jour', () => {
    const friday = slot({ id: 's2', weekday: 5 });
    expect(keepMoreOf(routine(friday), done)?.slot.id).toBe('s2');
    expect(keepMoreOf(routine(friday, slot()), done)?.slot.id).toBe('s1');
  });

  it('ne propose rien quand la mesure faite n’était pas prévue', () => {
    const open = slot({ planned_duration_minutes: null, planned_distance_meters: null });
    expect(
      keepMoreOf(routine(open), { ...done, plannedMinutes: null, plannedMeters: null }),
    ).toBeNull();
  });
});
