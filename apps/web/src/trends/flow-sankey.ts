import type { SessionFlowSummary } from '@myrte/database';

export interface FlowNode {
  id: string;
  column: 0 | 1 | 2;
  label: string;
  count: number;
  tone: 'plum' | 'mint' | 'sky' | 'amber' | 'neutral';
  x: number;
  y: number;
  height: number;
}

export interface FlowLink {
  id: string;
  from: string;
  to: string;
  count: number;
  tone: 'plum' | 'mint' | 'sky' | 'amber' | 'neutral';
  d: string;
  strokeWidth: number;
}

export interface FlowSankeyLayout {
  width: number;
  height: number;
  totalSessions: number;
  nodes: FlowNode[];
  links: FlowLink[];
  hasData: boolean;
}

const SVG_WIDTH = 640;
const SVG_HEIGHT = 270;
const NODE_WIDTH = 16;
const COL_X: [number, number, number] = [28, 312, 596];
const TOP_PAD = 18;
const BOTTOM_PAD = 18;
const NODE_GAP = 14;

function layoutColumn(
  items: Array<{
    id: string;
    label: string;
    count: number;
    tone: FlowNode['tone'];
  }>,
  column: 0 | 1 | 2,
): FlowNode[] {
  const nonZero = items.filter((item) => item.count > 0);
  if (nonZero.length === 0) return [];
  const total = nonZero.reduce((sum, item) => sum + item.count, 0);
  const availHeight = SVG_HEIGHT - TOP_PAD - BOTTOM_PAD - NODE_GAP * (nonZero.length - 1);
  let y = TOP_PAD;
  return nonZero.map((item) => {
    const height = Math.max(18, Math.round((item.count / Math.max(1, total)) * availHeight));
    const node: FlowNode = {
      ...item,
      column,
      x: COL_X[column],
      y,
      height,
    };
    y += height + NODE_GAP;
    return node;
  });
}

function makeRibbonPath(x1: number, y1: number, x2: number, y2: number): string {
  const mx = (x1 + x2) / 2;
  return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
}

/** Transforms a Postgres session flow summary into 3-column SVG Sankey nodes and cubic links. */
export function buildSessionFlowSankey(summary: SessionFlowSummary): FlowSankeyLayout {
  const totalSessions = summary.planned_total + summary.spontaneous_total;
  if (totalSessions <= 0) {
    return {
      width: SVG_WIDTH,
      height: SVG_HEIGHT,
      totalSessions: 0,
      nodes: [],
      links: [],
      hasData: false,
    };
  }

  const col0 = layoutColumn(
    [
      { id: 'src_planned', label: 'Prévues', count: summary.planned_total, tone: 'plum' },
      { id: 'src_spontaneous', label: 'Spontanées', count: summary.spontaneous_total, tone: 'sky' },
    ],
    0,
  );

  const col1 = layoutColumn(
    [
      { id: 'mid_as_planned', label: 'Comme prévu', count: summary.as_planned, tone: 'mint' },
      { id: 'mid_plan_b', label: 'Plan B activé', count: summary.plan_b, tone: 'plum' },
      { id: 'mid_adapted', label: 'Adaptées', count: summary.adapted, tone: 'sky' },
      { id: 'mid_rescheduled', label: 'Déplacées', count: summary.rescheduled, tone: 'amber' },
      { id: 'mid_pending', label: 'À venir', count: summary.pending, tone: 'neutral' },
      { id: 'mid_cancelled', label: 'Annulées', count: summary.cancelled, tone: 'neutral' },
      {
        id: 'mid_spontaneous',
        label: 'Hors planning',
        count: summary.spontaneous_total,
        tone: 'sky',
      },
    ],
    1,
  );

  const inProgressCount = summary.rescheduled + summary.pending;
  const col2 = layoutColumn(
    [
      { id: 'out_completed', label: 'Réalisées', count: summary.completed_total, tone: 'mint' },
      {
        id: 'out_in_progress',
        label: 'À venir ou reportées',
        count: inProgressCount,
        tone: 'amber',
      },
      { id: 'out_cancelled', label: 'Annulées', count: summary.cancelled, tone: 'neutral' },
    ],
    2,
  );

  const nodes = [...col0, ...col1, ...col2];
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const rawEdges: Array<{ from: string; to: string; count: number; tone: FlowNode['tone'] }> = [
    { from: 'src_planned', to: 'mid_as_planned', count: summary.as_planned, tone: 'mint' },
    { from: 'src_planned', to: 'mid_plan_b', count: summary.plan_b, tone: 'plum' },
    { from: 'src_planned', to: 'mid_adapted', count: summary.adapted, tone: 'sky' },
    { from: 'src_planned', to: 'mid_rescheduled', count: summary.rescheduled, tone: 'amber' },
    { from: 'src_planned', to: 'mid_pending', count: summary.pending, tone: 'neutral' },
    { from: 'src_planned', to: 'mid_cancelled', count: summary.cancelled, tone: 'neutral' },
    {
      from: 'src_spontaneous',
      to: 'mid_spontaneous',
      count: summary.spontaneous_total,
      tone: 'sky',
    },
    { from: 'mid_as_planned', to: 'out_completed', count: summary.as_planned, tone: 'mint' },
    { from: 'mid_plan_b', to: 'out_completed', count: summary.plan_b, tone: 'plum' },
    { from: 'mid_adapted', to: 'out_completed', count: summary.adapted, tone: 'sky' },
    { from: 'mid_spontaneous', to: 'out_completed', count: summary.spontaneous_total, tone: 'sky' },
    { from: 'mid_rescheduled', to: 'out_in_progress', count: summary.rescheduled, tone: 'amber' },
    { from: 'mid_pending', to: 'out_in_progress', count: summary.pending, tone: 'neutral' },
    { from: 'mid_cancelled', to: 'out_cancelled', count: summary.cancelled, tone: 'neutral' },
  ];

  const links: FlowLink[] = [];
  for (const edge of rawEdges) {
    if (edge.count <= 0) continue;
    const fromNode = byId.get(edge.from);
    const toNode = byId.get(edge.to);
    if (!fromNode || !toNode) continue;
    const y1 = fromNode.y + fromNode.height / 2;
    const y2 = toNode.y + toNode.height / 2;
    const strokeWidth = Math.max(4, Math.min(26, Math.round((edge.count / totalSessions) * 44)));
    links.push({
      id: `${edge.from}->${edge.to}`,
      from: edge.from,
      to: edge.to,
      count: edge.count,
      tone: edge.tone,
      d: makeRibbonPath(fromNode.x + NODE_WIDTH, y1, toNode.x, y2),
      strokeWidth,
    });
  }

  return {
    width: SVG_WIDTH,
    height: SVG_HEIGHT,
    totalSessions,
    nodes,
    links,
    hasData: true,
  };
}
