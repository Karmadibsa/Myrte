import { describe, expect, it } from 'vitest';
import { buildFlowLayout, meanCurve, sharePct } from './admin-flow-view';

const sankey = {
  sessions: 10,
  source_to_context: [
    { source: 'planned', context: 'normal', count: 6 },
    { source: 'planned', context: 'weather', count: 2 },
    { source: 'spontaneous', context: 'normal', count: 2 },
  ],
  context_to_outcome: [
    { context: 'normal', outcome: 'maintained', count: 7 },
    { context: 'normal', outcome: 'cancelled', count: 1 },
    { context: 'weather', outcome: 'adapted', count: 1 },
    { context: 'weather', outcome: 'saved', count: 1 },
  ],
};

describe('flow layout', () => {
  const layout = buildFlowLayout(sankey);

  it('keeps every column equal to the session total and nodes inside the canvas', () => {
    for (const column of [0, 1, 2]) {
      const sum = layout.nodes.filter((n) => n.column === column).reduce((a, n) => a + n.value, 0);
      expect(sum).toBe(10);
    }
    for (const n of layout.nodes) {
      expect(n.y).toBeGreaterThanOrEqual(0);
      expect(n.y + n.height).toBeLessThanOrEqual(layout.height + 0.001);
    }
  });

  it('gives each link a width proportional to its count and ties it to existing nodes', () => {
    const ids = new Set(layout.nodes.map((n) => n.id));
    for (const l of layout.links) {
      expect(ids.has(l.source) && ids.has(l.target)).toBe(true);
    }
    const w = (c: number) => layout.links.find((l) => l.count === c)!.width;
    expect(w(7) / w(1)).toBeCloseTo(7, 5);
  });

  it('colours outcomes with the semantic palette', () => {
    const tone = (id: string) => layout.nodes.find((n) => n.id === id)!.tone;
    expect(tone('2:maintained')).toContain('done');
    expect(tone('2:cancelled')).toContain('cancelled');
    expect(tone('2:saved')).toContain('planb');
  });

  it('handles an empty flow', () => {
    expect(
      buildFlowLayout({ sessions: 0, source_to_context: [], context_to_outcome: [] }).nodes,
    ).toEqual([]);
    expect(sharePct(0, 0)).toBe(0);
    expect(sharePct(1, 3)).toBe(33);
  });
});

describe('mean curve', () => {
  it('averages each milestone and reports its sample size', () => {
    const series = [
      {
        participant_code: 'P01',
        category: 'wellbeing' as const,
        unit: null,
        start_value: 4,
        points: [
          { day: 0, value: 4 },
          { day: 28, value: 6 },
        ],
      },
      {
        participant_code: 'P02',
        category: 'wellbeing' as const,
        unit: null,
        start_value: 5,
        points: [{ day: 0, value: 5 }],
      },
      {
        participant_code: 'P03',
        category: 'sport_cap' as const,
        unit: 'km',
        start_value: 5,
        points: [{ day: 0, value: 5 }],
      },
    ];
    // Un relevé après J28 reste hors de la courbe.
    series[0]!.points.push({ day: 35, value: 9 });
    expect(meanCurve({ series })).toEqual([
      { day: 0, mean: 4.5, n: 2 },
      { day: 28, mean: 6, n: 1 },
    ]);
  });
});
