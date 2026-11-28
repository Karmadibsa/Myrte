import { describe, expect, it } from 'vitest';
import { computeSankeyFlows } from '../analytics/bilan-metrics';
import { createInitialPrototypeStore } from '../state/prototype-store';
import { buildSessionSankeyLayout } from './sankey-layout';

describe('d3-sankey layout helper', () => {
  it('computes conserved d3-sankey nodes and Bezier ribbon paths from Axel S1-S4 sessions', () => {
    const store = createInitialPrototypeStore();
    const axelSessions = store.sessions.filter((s) => s.personaId === 'axel');
    const summary = computeSankeyFlows(axelSessions);
    const layout = buildSessionSankeyLayout(summary);

    expect(layout.nodes.length).toBeGreaterThanOrEqual(5);
    expect(layout.links.length).toBeGreaterThanOrEqual(4);
    expect(layout.totalValue).toBe(summary.initialPlannedCount + summary.bonusCount);

    const col0Sum = layout.nodes.filter((n) => n.column === 0).reduce((acc, n) => acc + n.value, 0);
    const col1Sum = layout.nodes.filter((n) => n.column === 1).reduce((acc, n) => acc + n.value, 0);
    const col2Sum = layout.nodes.filter((n) => n.column === 2).reduce((acc, n) => acc + n.value, 0);

    expect(col0Sum).toBe(layout.totalValue);
    expect(col1Sum).toBe(layout.totalValue);
    expect(col2Sum).toBe(layout.totalValue);

    for (const node of layout.nodes) {
      expect(node.x1).toBeGreaterThan(node.x0);
      expect(node.y1).toBeGreaterThan(node.y0);
    }

    for (const link of layout.links) {
      expect(link.pathD.startsWith('M')).toBe(true);
      expect(link.pathD).toContain('C');
      expect(link.width).toBeGreaterThan(0);
    }
  });

  it('returns an empty layout safely when no sessions match a filter', () => {
    const emptySummary = computeSankeyFlows([]);
    const layout = buildSessionSankeyLayout(emptySummary);
    expect(layout.nodes).toEqual([]);
    expect(layout.links).toEqual([]);
    expect(layout.totalValue).toBe(0);
  });
});
