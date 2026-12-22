import { describe, expect, it } from 'vitest';
import {
  draftFromSlot,
  newSlotDraft,
  readSlotDraft,
  requireRoutine,
  requireWeekContract,
  slotMeasures,
  slotWhen,
} from './routine';

const slot = {
  id: '11111111-1111-4111-8111-111111111111',
  activity_type_id: '22222222-2222-4222-8222-222222222222',
  activity_label: 'Course',
  weekday: 3,
  moment: 'after_work' as const,
  fixed_time: null,
  planned_duration_minutes: 45,
  planned_distance_meters: 7500,
  company: 'group' as const,
  plan_b_description: 'Mardi matin',
};

describe('semaine-type', () => {
  it('ne propose ni jour ni moment ni nombre à la place de la personne', () => {
    expect(newSlotDraft()).toMatchObject({ day: null, when: null, duration: '', company: null });
    expect(readSlotDraft(newSlotDraft('x')).error).toMatch(/jour/);
  });

  it('relit un créneau sans rien changer', () => {
    const { activity_label: _label, ...sent } = slot;
    expect(readSlotDraft(draftFromSlot(slot)).slot).toEqual(sent);
  });

  it('efface le moment et l’heure quand le jour devient libre', () => {
    const read = readSlotDraft({ ...draftFromSlot(slot), day: 'free' });
    expect(read.slot).toMatchObject({ weekday: null, moment: null, fixed_time: null });
  });

  it('demande l’heure, une durée entière et une distance lisible', () => {
    const draft = draftFromSlot(slot);
    expect(readSlotDraft({ ...draft, when: 'time' }).error).toMatch(/heure/);
    expect(readSlotDraft({ ...draft, duration: '4,5' }).error).toMatch(/minutes/);
    expect(readSlotDraft({ ...draft, distance: 'loin' }).error).toMatch(/kilomètres/);
  });

  it('dit quand, en français', () => {
    expect(slotWhen(slot)).toBe('Mercredi, après le travail');
    expect(slotWhen({ weekday: 6, moment: null, fixed_time: '19:00' })).toBe('Samedi, 19 h');
    expect(slotWhen({ weekday: null, moment: null, fixed_time: null })).toBe('Jour libre');
    expect(slotMeasures(slot)).toBe('45 min · 7,5\u00a0km');
  });

  it('refuse une réponse mal formée au lieu de montrer une semaine vide', () => {
    expect(requireRoutine({ starts_on: '2026-12-28', slots: [slot] }).slots).toHaveLength(1);
    expect(() => requireRoutine(null)).toThrow();
    expect(() =>
      requireRoutine({ starts_on: '2026-12-28', slots: [{ ...slot, weekday: 9 }] }),
    ).toThrow();
    expect(() => requireWeekContract({ week_start: '2026-12-28' })).toThrow();
  });
});
