import { describe, expect, it } from 'vitest';
import type { SessionFlowSummary } from '@myrte/database';
import { buildSessionFlowSankey } from './flow-sankey';

const emptySummary: SessionFlowSummary = {
  window_days: 28,
  planned_total: 0,
  spontaneous_total: 0,
  as_planned: 0,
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
    expect(layout.links.every((l) => l.d.startsWith('M ') && l.strokeWidth >= 4)).toBe(true);
  });
});
