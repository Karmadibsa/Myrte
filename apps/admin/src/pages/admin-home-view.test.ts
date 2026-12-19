import { describe, expect, it } from 'vitest';
import {
  applyTileOrder,
  biggestFunnelLoss,
  buildTodo,
  dataAgeLabel,
  h1TileProgress,
  h2MechanismsWithTrace,
  moveTile,
} from './admin-home-view';

describe('admin home view', () => {
  it('keeps the five tiles whatever is stored', () => {
    expect(applyTileOrder(null)).toEqual(['places', 'funnel', 'h1', 'h2', 'todo']);
    expect(applyTileOrder(['todo', 'bogus', 'todo', 'h1'])).toEqual([
      'todo',
      'h1',
      'places',
      'funnel',
      'h2',
    ]);
  });

  it('moves a tile within bounds only', () => {
    const order = applyTileOrder(null);
    expect(moveTile(order, 'places', -1)).toBe(order);
    expect(moveTile(order, 'todo', 1)).toBe(order);
    expect(moveTile(order, 'funnel', -1).slice(0, 2)).toEqual(['funnel', 'places']);
  });

  it('finds the step that loses the most people', () => {
    const loss = biggestFunnelLoss({
      steps: [
        { key: 'j0', label: 'J0', count: 10 },
        { key: 's1', label: 'S1', count: 9 },
        { key: 'j14', label: 'J14', count: 4 },
      ],
    });
    expect(loss).toEqual({ label: 'J14', lost: 5, from: 9, retention: 44 });
    expect(biggestFunnelLoss({ steps: [{ key: 'j0', label: 'J0', count: 3 }] })).toBeNull();
    expect(
      biggestFunnelLoss({
        steps: [
          { key: 'a', label: 'A', count: 0 },
          { key: 'b', label: 'B', count: 0 },
        ],
      }),
    ).toBeNull();
  });

  it('counts H2 mechanisms that have a trace', () => {
    const base = { motivation: {}, maintenance: {}, pressure_reported: 0, label: '' };
    expect(
      h2MechanismsWithTrace({
        mechanisms: [
          { ...base, key: 'circle', trace_available: true, exposed: 3, effective: 1 },
          { ...base, key: 'outings', trace_available: false, exposed: null, effective: null },
          { ...base, key: 'support', trace_available: true, exposed: 5, effective: 0 },
        ],
      }),
    ).toEqual({ traced: 1, total: 3 });
  });

  it('reports H1 progress against the required five', () => {
    expect(h1TileProgress({ evaluable: 3 })).toEqual({ value: 3, required: 5, reached: false });
    expect(h1TileProgress({ evaluable: 5 }).reached).toBe(true);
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

  it('dates the data by age', () => {
    const t = new Date('2026-12-19T10:00:00Z');
    expect(dataAgeLabel(t, new Date('2026-12-19T10:00:20Z'))).toBe('à l’instant');
    expect(dataAgeLabel(t, new Date('2026-12-19T10:05:00Z'))).toBe('il y a 5 min');
    expect(dataAgeLabel(t, new Date('2026-12-19T12:00:00Z'))).toBe('il y a 2 h');
  });
});
