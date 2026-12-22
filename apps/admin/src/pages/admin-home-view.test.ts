import { describe, expect, it } from 'vitest';
import {
  applyTileOrder,
  buildTodo,
  dataAgeLabel,
  h2MechanismsWithTrace,
  moveTile,
} from './admin-home-view';

describe('admin home view', () => {
  it('keeps the five tiles whatever is stored', () => {
    expect(applyTileOrder(null)).toEqual(['todo', 'h1', 'h2', 'funnel', 'places']);
    expect(applyTileOrder(['todo', 'bogus', 'todo', 'h1'])).toEqual([
      'todo',
      'h1',
      'h2',
      'funnel',
      'places',
    ]);
  });

  it('moves a tile within bounds only', () => {
    const order = applyTileOrder(null);
    expect(moveTile(order, 'todo', -1)).toBe(order);
    expect(moveTile(order, 'places', 1)).toBe(order);
    expect(moveTile(order, 'h1', -1).slice(0, 2)).toEqual(['h1', 'todo']);
  });

  it('counts H2 mechanisms that have a trace', () => {
    const base = {
      motivation: {},
      maintenance: {},
      pressure_reported: 0,
      label: '',
      exposed_without_creator: null,
      effective_without_creator: 0,
      reading: 'too_few',
      reading_without_creator: 'too_few',
    } as const;
    expect(
      h2MechanismsWithTrace({
        mechanisms: [
          { ...base, key: 'circle', trace_available: true, exposed: 3, effective: 1 },
          { ...base, key: 'outings', trace_available: false, exposed: null, effective: null },
          { ...base, key: 'support', trace_available: true, exposed: 5, effective: 0 },
        ],
      }),
    ).toEqual({ traced: 1, measured: 2, total: 3 });
  });

  it('lists only what needs a decision', () => {
    expect(buildTodo({ to_review: [] }, { not_notified: 0 }, true)).toEqual([]);
    const items = buildTodo(
      {
        to_review: [{ actor: 'P01', requests_24h: 30, encouragements_24h: 0, invites_24h: 0 }],
      },
      { not_notified: 4 },
      true,
    );
    expect(items.map((i) => i.key)).toEqual(['review', 'waitlist']);
    expect(buildTodo({ to_review: [] }, { not_notified: 4 }, false)).toEqual([]);
    // Inscriptions à l'étude fermées mais création de compte ouverte : on propose de prévenir.
    expect(buildTodo({ to_review: [] }, { not_notified: 2 }, true).map((i) => i.key)).toEqual([
      'waitlist',
    ]);
  });

  it('puts open questionnaires first, with who and until when', () => {
    const items = buildTodo({ to_review: [] }, { not_notified: 2 }, true, [
      { key: 'J28', codes: ['P08'], firstClose: '2026-12-24', lastClose: '2026-12-24' },
      { key: 'J14', codes: ['P04', 'P05'], firstClose: '2026-12-25', lastClose: '2026-12-26' },
    ]);
    expect(items.map((i) => i.key)).toEqual(['open-J28', 'open-J14', 'waitlist']);
    expect(items[0]!.label).toBe('Bilan J28 à rendre : P08 (jusqu’au 24 déc.)');
    expect(items[1]!.label).toBe('Point J14 à rendre : P04 et P05 (premier délai le 25 déc.)');
  });

  it('dates the data by age', () => {
    const t = new Date('2026-12-19T10:00:00Z');
    expect(dataAgeLabel(t, new Date('2026-12-19T10:00:20Z'))).toBe('à l’instant');
    expect(dataAgeLabel(t, new Date('2026-12-19T10:05:00Z'))).toBe('il y a 5 min');
    expect(dataAgeLabel(t, new Date('2026-12-19T12:00:00Z'))).toBe('il y a 2 h');
  });
});
