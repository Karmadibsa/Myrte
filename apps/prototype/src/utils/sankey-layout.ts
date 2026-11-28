import {
  sankey,
  sankeyLeft,
  sankeyLinkHorizontal,
  type SankeyGraph,
  type SankeyLink,
  type SankeyNode,
} from 'd3-sankey';
import type { SankeyFlowSummary, SankeyOutcomeId } from '../analytics/bilan-metrics';

export type SankeyColumnIndex = 0 | 1 | 2;

export interface SankeyRawNode {
  id: string;
  label: string;
  sublabel?: string;
  column: SankeyColumnIndex;
  colorVar: string;
  outcomeId?: SankeyOutcomeId;
}

export interface SankeyRawLink {
  id: string;
  source: string;
  target: string;
  value: number;
  outcomeId?: SankeyOutcomeId;
  colorVar: string;
  targetColorVar: string;
}

export interface ComputedSankeyNode {
  id: string;
  label: string;
  sublabel?: string;
  column: SankeyColumnIndex;
  colorVar: string;
  outcomeId?: SankeyOutcomeId;
  value: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface ComputedSankeyLink {
  id: string;
  sourceId: string;
  targetId: string;
  sourceX1: number;
  targetX0: number;
  value: number;
  width: number;
  pathD: string;
  colorVar: string;
  targetColorVar: string;
  outcomeId?: SankeyOutcomeId;
}

export interface ComputedSankeyLayout {
  nodes: ComputedSankeyNode[];
  links: ComputedSankeyLink[];
  totalValue: number;
}

export interface SankeyLayoutDimensions {
  width: number;
  height: number;
  extent?: [[number, number], [number, number]];
  nodeWidth?: number;
  nodePadding?: number;
}

export interface SankeyOutcomeMeta {
  id: SankeyOutcomeId;
  shortLabel: string;
  colorVar: string;
  badgeTone: 'success' | 'info' | 'warning' | 'neutral' | 'danger';
}

export const SANKEY_OUTCOME_META: readonly SankeyOutcomeMeta[] = [
  {
    id: 'maintained',
    shortLabel: 'Maintenues',
    colorVar: 'var(--color-success)',
    badgeTone: 'success',
  },
  {
    id: 'plan_b_rescheduled',
    shortLabel: 'Plan B / Décalées',
    colorVar: 'var(--color-info)',
    badgeTone: 'info',
  },
  {
    id: 'adapted',
    shortLabel: 'Adaptées',
    colorVar: 'var(--color-warning)',
    badgeTone: 'warning',
  },
  {
    id: 'rest',
    shortLabel: 'Repos choisi',
    colorVar: 'var(--color-text-muted)',
    badgeTone: 'neutral',
  },
  {
    id: 'cancelled',
    shortLabel: 'Annulées',
    colorVar: 'var(--color-danger)',
    badgeTone: 'danger',
  },
];

const OUTCOME_COLOR_MAP: Record<SankeyOutcomeId, { label: string; colorVar: string }> = {
  maintained: { label: 'Maintenues', colorVar: 'var(--color-success)' },
  plan_b_rescheduled: { label: 'Plan B / Décalées', colorVar: 'var(--color-info)' },
  adapted: { label: 'Adaptées', colorVar: 'var(--color-warning)' },
  rest: { label: 'Repos choisi', colorVar: 'var(--color-text-muted)' },
  cancelled: { label: 'Annulées', colorVar: 'var(--color-danger)' },
};

export function buildSankeyGraphFromSummary(summary: SankeyFlowSummary): {
  nodes: SankeyRawNode[];
  links: SankeyRawLink[];
} {
  const originToCtx = new Map<string, number>();
  const ctxToOutcome = new Map<
    string,
    { source: string; target: string; outcomeId: SankeyOutcomeId; value: number }
  >();

  let hasPlanned = false;
  let hasBonus = false;
  let hasSmooth = false;
  let hasObstacle = false;
  const activeOutcomes = new Set<SankeyOutcomeId>();

  const outcomeOrder: readonly SankeyOutcomeId[] = [
    'maintained',
    'plan_b_rescheduled',
    'adapted',
    'rest',
    'cancelled',
  ];

  for (const outcomeId of outcomeOrder) {
    const bucket = summary.outcomes[outcomeId];
    for (const s of bucket.sessions) {
      const originId = s.inInitialContract && !s.isSpontaneousBonus ? 'orig_planned' : 'orig_bonus';
      const ctxId = s.obstacle === 'none' ? 'ctx_smooth' : 'ctx_obstacle';
      const outId = `out_${outcomeId}`;

      if (originId === 'orig_planned') hasPlanned = true;
      else hasBonus = true;

      if (ctxId === 'ctx_smooth') hasSmooth = true;
      else hasObstacle = true;

      activeOutcomes.add(outcomeId);

      const ocKey = `${originId}__${ctxId}`;
      originToCtx.set(ocKey, (originToCtx.get(ocKey) ?? 0) + 1);

      const coKey = `${ctxId}__${outId}`;
      const existing = ctxToOutcome.get(coKey);
      if (existing) {
        existing.value += 1;
      } else {
        ctxToOutcome.set(coKey, {
          source: ctxId,
          target: outId,
          outcomeId,
          value: 1,
        });
      }
    }
  }

  const nodes: SankeyRawNode[] = [];
  if (hasPlanned) {
    nodes.push({
      id: 'orig_planned',
      label: 'Prévues',
      sublabel: 'Contrat S1–S4',
      column: 0,
      colorVar: 'var(--color-brand)',
    });
  }
  if (hasBonus) {
    nodes.push({
      id: 'orig_bonus',
      label: 'Bonus',
      sublabel: 'Spontanées',
      column: 0,
      colorVar: 'var(--color-info)',
    });
  }
  if (hasSmooth) {
    nodes.push({
      id: 'ctx_smooth',
      label: 'Sans obstacle',
      sublabel: 'Créneau fluide',
      column: 1,
      colorVar: 'var(--color-success)',
    });
  }
  if (hasObstacle) {
    nodes.push({
      id: 'ctx_obstacle',
      label: 'Imprévus',
      sublabel: 'Aléas du réel',
      column: 1,
      colorVar: 'var(--color-warning)',
    });
  }

  for (const outcomeId of outcomeOrder) {
    if (!activeOutcomes.has(outcomeId)) continue;
    const meta = OUTCOME_COLOR_MAP[outcomeId];
    nodes.push({
      id: `out_${outcomeId}`,
      label: meta.label,
      column: 2,
      colorVar: meta.colorVar,
      outcomeId,
    });
  }

  const links: SankeyRawLink[] = [];
  for (const [key, value] of originToCtx.entries()) {
    const [source, target] = key.split('__') as [string, string];
    links.push({
      id: `link-${key}`,
      source,
      target,
      value,
      colorVar: source === 'orig_bonus' ? 'var(--color-info)' : 'var(--color-brand)',
      targetColorVar: target === 'ctx_smooth' ? 'var(--color-success)' : 'var(--color-warning)',
    });
  }

  for (const [key, entry] of ctxToOutcome.entries()) {
    links.push({
      id: `link-${key}`,
      source: entry.source,
      target: entry.target,
      value: entry.value,
      outcomeId: entry.outcomeId,
      colorVar: entry.source === 'ctx_smooth' ? 'var(--color-success)' : 'var(--color-warning)',
      targetColorVar: OUTCOME_COLOR_MAP[entry.outcomeId].colorVar,
    });
  }

  return { nodes, links };
}

export function computeD3SankeyLayout(
  rawNodes: readonly SankeyRawNode[],
  rawLinks: readonly SankeyRawLink[],
  dims: SankeyLayoutDimensions,
): ComputedSankeyLayout {
  if (rawNodes.length === 0 || rawLinks.length === 0) {
    return { nodes: [], links: [], totalValue: 0 };
  }

  type N = SankeyNode<SankeyRawNode, SankeyRawLink>;
  type L = SankeyLink<SankeyRawNode, SankeyRawLink>;

  const extent =
    dims.extent ??
    ([
      [124, 48],
      [dims.width - 176, dims.height - 38],
    ] as [[number, number], [number, number]]);

  const generator = sankey<SankeyRawNode, SankeyRawLink>()
    .nodeId((d) => d.id)
    .nodeAlign(sankeyLeft)
    .nodeWidth(dims.nodeWidth ?? 14)
    .nodePadding(dims.nodePadding ?? 18)
    .extent(extent);

  const graphInput: SankeyGraph<SankeyRawNode, SankeyRawLink> = {
    nodes: rawNodes.map((n) => ({ ...n })),
    links: rawLinks.map((l) => ({ ...l })),
  };

  const laidOut = generator(graphInput);
  const pathGen = sankeyLinkHorizontal<SankeyRawNode, SankeyRawLink>();

  const nodes: ComputedSankeyNode[] = laidOut.nodes.map((node: N) => ({
    id: node.id,
    label: node.label,
    ...(node.sublabel ? { sublabel: node.sublabel } : {}),
    column: node.column,
    colorVar: node.colorVar,
    ...(node.outcomeId ? { outcomeId: node.outcomeId } : {}),
    value: node.value ?? 0,
    x0: node.x0 ?? 0,
    x1: node.x1 ?? 0,
    y0: node.y0 ?? 0,
    y1: node.y1 ?? 0,
  }));

  const links: ComputedSankeyLink[] = laidOut.links.map((link: L) => {
    const src = link.source as N;
    const dst = link.target as N;
    return {
      id: link.id,
      sourceId: src.id,
      targetId: dst.id,
      sourceX1: src.x1 ?? 0,
      targetX0: dst.x0 ?? 0,
      value: link.value,
      width: link.width ?? 2,
      pathD: pathGen(link) ?? '',
      colorVar: link.colorVar,
      targetColorVar: link.targetColorVar,
      ...(link.outcomeId ? { outcomeId: link.outcomeId } : {}),
    };
  });

  const totalValue = nodes.filter((n) => n.column === 0).reduce((acc, item) => acc + item.value, 0);

  return { nodes, links, totalValue };
}

export function buildSessionSankeyLayout(
  summary: SankeyFlowSummary,
  dims: SankeyLayoutDimensions = { width: 700, height: 286 },
): ComputedSankeyLayout {
  const { nodes, links } = buildSankeyGraphFromSummary(summary);
  return computeD3SankeyLayout(nodes, links, dims);
}
