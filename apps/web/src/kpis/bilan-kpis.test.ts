import { describe, expect, it } from 'vitest';
import {
  elevationOf,
  formatMeasures,
  formatMinutes,
  regularityOf,
  requireBilanKpis,
  volumeOf,
  type BilanKpis,
} from './bilan-kpis';

const week = (index: number, over: Partial<BilanKpis['weeks'][number]> = {}) => ({
  week_start: new Date(Date.UTC(2026, 10, 2 + index * 7)).toISOString().slice(0, 10),
  target: 3,
  contract: 3,
  done: 2,
  paused: false,
  ...over,
});
const kpis = (over: Partial<BilanKpis> = {}): BilanKpis => ({
  since: '2026-11-30',
  weeks: Array.from({ length: 8 }, (_, index) => week(index)),
  adapted: { sessions: 0, minutes: 0, meters: 0, kept: 0 },
  volumes: [
    { activity_label: 'Course', sessions: 4, minutes: 150, meters: 24000 },
    { activity_label: 'Yoga', sessions: 2, minutes: 60, meters: 0 },
  ],
  company: [{ company: 'solo', due: 3, done: 2 }],
  encouragements: { sent: 1, received: 2 },
  ...over,
});

describe('chiffres clés du Bilan', () => {
  it('compare quatre semaines aux quatre d’avant, sans les semaines en pause', () => {
    const weeks = kpis().weeks.map((row, index) =>
      index === 7
        ? { ...row, contract: 0, done: 0, paused: true }
        : index < 4
          ? { ...row, done: 3 }
          : row,
    );
    expect(regularityOf(kpis({ weeks }))).toEqual({
      done: 6,
      contract: 9,
      percent: 67,
      previousPercent: 100,
      pausedWeeks: 1,
    });
  });

  it('ne donne pas de pourcentage sans séance arrivée à échéance', () => {
    const weeks = kpis().weeks.map((row) => ({ ...row, contract: 0, done: 0 }));
    expect(regularityOf(kpis({ weeks }))).toMatchObject({ percent: null, previousPercent: null });
  });

  it('additionne le volume, avec un filtre par sport', () => {
    expect(volumeOf(kpis(), null)).toEqual({ sessions: 6, minutes: 210, meters: 24000 });
    expect(volumeOf(kpis(), 'Yoga')).toEqual({ sessions: 2, minutes: 60, meters: 0 });
  });

  it('écrit les durées et les distances, sans zéro trompeur', () => {
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(125)).toBe('2 h 05');
    expect(formatMeasures({ sessions: 1, minutes: 130, meters: 18250 })).toBe('2 h 10 · 18,3 km');
    expect(formatMeasures({ sessions: 1, minutes: 0, meters: 0, gain: 450 })).toBe('450 m D+');
    expect(formatMeasures({ sessions: 1, minutes: 0, meters: 0 })).toBeNull();
  });

  it('additionne le dénivelé, avec le même filtre', () => {
    const rows = [
      { activity_label: 'Trail', gain_meters: 450, loss_meters: 430, adapted_gain_meters: 100 },
      { activity_label: 'Vélo', gain_meters: 300, loss_meters: 0, adapted_gain_meters: 0 },
    ];
    expect(elevationOf(rows, null)).toEqual({ gain: 750, loss: 430, adapted: 100 });
    expect(elevationOf(rows, 'Vélo')).toEqual({ gain: 300, loss: 0, adapted: 0 });
  });

  it('refuse une réponse incomplète', () => {
    expect(requireBilanKpis(kpis())).toEqual(kpis());
    expect(() => requireBilanKpis({ ...kpis(), weeks: [] })).toThrow();
    expect(() => requireBilanKpis(null)).toThrow();
  });
});
