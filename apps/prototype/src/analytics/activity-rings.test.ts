import { describe, expect, it } from 'vitest';
import { buildRingsAriaLabel, computeRingArcs, type ActivityRingInput } from './activity-rings';

const SAMPLE_RINGS: ActivityRingInput[] = [
  {
    id: 'rhythm',
    label: 'Rythme actif',
    progressPct: 125,
    valueText: '5/4',
    metaText: '125 % actif',
    tone: 'brand',
  },
  {
    id: 'volume',
    label: 'Temps actif',
    progressPct: 75,
    valueText: '135 min',
    metaText: 'sur 180 min',
    tone: 'success',
  },
  {
    id: 'planb',
    label: 'Plan B',
    progressPct: 0,
    valueText: '0',
    metaText: 'aucun imprévu',
    tone: 'info',
  },
];

describe('computeRingArcs', () => {
  it('computes base sweep, overflow above 100%, and zero clamping cleanly', () => {
    const arcs = computeRingArcs(SAMPLE_RINGS);
    expect(arcs).toHaveLength(3);

    const outer = arcs[0]!;
    expect(outer.hasOverflow).toBe(true);
    expect(outer.clampedPct).toBe(100);
    expect(outer.overflowPct).toBe(25);
    expect(outer.baseOffset).toBeCloseTo(0, 4);
    expect(outer.overflowOffset).toBeCloseTo(outer.circumference * 0.75, 2);

    const middle = arcs[1]!;
    expect(middle.hasOverflow).toBe(false);
    expect(middle.clampedPct).toBe(75);
    expect(middle.baseOffset).toBeCloseTo(middle.circumference * 0.25, 2);

    const inner = arcs[2]!;
    expect(inner.hasOverflow).toBe(false);
    expect(inner.clampedPct).toBe(0);
    expect(inner.baseOffset).toBeCloseTo(inner.circumference, 2);
  });

  it('builds a descriptive French aria-label for screen readers', () => {
    const label = buildRingsAriaLabel(SAMPLE_RINGS);
    expect(label).toContain('Rythme actif : 5/4 (125 % actif)');
    expect(label).toContain('Temps actif : 135 min (sur 180 min)');
  });
});
