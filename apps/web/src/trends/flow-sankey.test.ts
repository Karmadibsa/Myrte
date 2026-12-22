import { describe, expect, it } from 'vitest';
import type { SessionFlowSummary } from '@myrte/database';
import { buildSessionFlowSankey, hitBands } from './flow-sankey';

const emptySummary: SessionFlowSummary = {
  window_days: 28,
  planned_total: 0,
  spontaneous_total: 0,
  as_planned: 0,
  plus: 0,
  rest: 0,
  plan_b: 0,
  adapted: 0,
  rescheduled: 0,
  pending: 0,
  cancelled: 0,
  completed_total: 0,
  saved_counterfactual: 0,
};

describe('buildSessionFlowSankey', () => {
  it('returns an empty layout when the user has zero sessions in the window', () => {
    const layout = buildSessionFlowSankey(emptySummary);
    expect(layout.hasData).toBe(false);
    expect(layout.nodes).toHaveLength(0);
    expect(layout.links).toHaveLength(0);
  });

  it('builds 3-column nodes and non-zero cubic links matching session counts', () => {
    const layout = buildSessionFlowSankey({
      window_days: 28,
      planned_total: 6,
      spontaneous_total: 2,
      as_planned: 2,
      plus: 0,
      rest: 0,
      plan_b: 2,
      adapted: 1,
      rescheduled: 0,
      pending: 0,
      cancelled: 1,
      completed_total: 7,
      saved_counterfactual: 2,
    });

    expect(layout.hasData).toBe(true);
    expect(layout.totalSessions).toBe(8);
    expect(layout.nodes.some((n) => n.id === 'mid_plan_b' && n.count === 2)).toBe(true);
    expect(layout.links.some((l) => l.id === 'src_planned->mid_plan_b' && l.count === 2)).toBe(
      true,
    );
    expect(layout.links.every((l) => l.d.startsWith('M ') && l.thickness > 0)).toBe(true);
  });

  it('garde une seule échelle et reste dans le cadre, même avec toutes les étapes', () => {
    const full: SessionFlowSummary = {
      window_days: 28,
      planned_total: 28,
      spontaneous_total: 1,
      as_planned: 20,
      plus: 1,
      rest: 1,
      plan_b: 1,
      adapted: 1,
      rescheduled: 1,
      pending: 1,
      cancelled: 2,
      completed_total: 24,
      saved_counterfactual: 0,
    };
    for (const narrow of [false, true]) {
      const layout = buildSessionFlowSankey(full, narrow);
      const scales = layout.nodes.map((n) => n.height / n.count);
      expect(Math.max(...scales) - Math.min(...scales)).toBeLessThan(1e-9);
      for (const n of layout.nodes) {
        expect(n.y).toBeGreaterThanOrEqual(0);
        expect(n.y + n.height).toBeLessThanOrEqual(layout.height);
      }
      const bands = hitBands(layout.nodes, layout.height);
      for (const column of [0, 1, 2]) {
        let end = 0;
        for (const n of layout.nodes.filter((node) => node.column === column)) {
          const band = bands.get(n.id)!;
          if (narrow) expect(band.height).toBeGreaterThanOrEqual(44);
          expect(band.y).toBeGreaterThanOrEqual(end - 1e-9);
          end = band.y + band.height;
        }
        expect(end).toBeLessThanOrEqual(layout.height + 1e-9);
      }
    }
  });
});
