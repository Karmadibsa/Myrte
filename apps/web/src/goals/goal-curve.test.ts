import { describe, expect, it } from 'vitest';
import { buildGoalCurve } from './goal-curve';

describe('buildGoalCurve', () => {
  it('ne trace rien avec moins de deux mesures', () => {
    expect(buildGoalCurve([{ value: 3, recorded_on: '2026-12-01' }], 10)).toBeNull();
  });
  it('place les mesures dans l’ordre du temps et la cible sur l’échelle', () => {
    const c = buildGoalCurve(
      [
        { value: 8, recorded_on: '2026-12-15' },
        { value: 4, recorded_on: '2026-12-01' },
        { value: 6, recorded_on: '2026-12-08' },
      ],
      10,
    )!;
    expect(c.points.map((p) => p.value)).toEqual([4, 6, 8]);
    expect(c.points[0]!.x).toBeLessThan(c.points[2]!.x);
    expect(c.points[2]!.y).toBeLessThan(c.points[0]!.y); // plus haut = plus grand
    expect(c.targetY).not.toBeNull();
    expect(c.targetY!).toBeLessThan(c.points[2]!.y);
  });
  it('respecte une échelle fixe (repère sur 10)', () => {
    const c = buildGoalCurve(
      [
        { value: 5, recorded_on: '2026-12-01' },
        { value: 5, recorded_on: '2026-12-08' },
      ],
      null,
      { min: 1, max: 10 },
    )!;
    expect(c.targetY).toBeNull();
    expect(c.points[0]!.y).toBe(c.points[1]!.y);
  });
});
