import type { SessionFlowSummary } from '@myrte/database';

/** Mêmes couleurs que les barres par semaine : vert fait, ambre adapté, corail annulé. */
export type FlowTone = 'plum' | 'mint' | 'sky' | 'indigo' | 'amber' | 'coral' | 'slate' | 'neutral';

export interface FlowNode {
  id: string;
  column: 0 | 1 | 2;
  label: string;
  count: number;
  tone: FlowTone;
  x: number;
  y: number;
  height: number;
}

export interface FlowLink {
  id: string;
  from: string;
  to: string;
  count: number;
  tone: FlowTone;
  d: string;
  /** Épaisseur du ruban, proportionnelle au nombre de séances. */
  thickness: number;
}

export interface FlowSankeyLayout {
  width: number;
  height: number;
  totalSessions: number;
  nodes: FlowNode[];
  links: FlowLink[];
  hasData: boolean;
}

/** Étroit : dessiné à la taille d'un téléphone, pour des étiquettes lisibles sans réduction. */
const SIZES = {
  wide: { width: 680, height: 290, colX: [0, 270, 540] },
  narrow: { width: 340, height: 330, colX: [0, 98, 238] },
} as const;
export const NODE_WIDTH = 14;
const PAD = 12;
/** Écart entre deux étapes : la place d'une ligne d'étiquette, même pour une seule séance. */
const NODE_GAP = 20;

/** Hauteur minimale d'une zone de toucher, dans l'unité du dessin (échelle 1 sur téléphone). */
const HIT = 46;

type Item = { id: string; label: string; count: number; tone: FlowTone };

function layoutColumn(
  items: Item[],
  column: 0 | 1 | 2,
  x: number,
  height: number,
  scale: number,
): FlowNode[] {
  const used = items.reduce((sum, item) => sum + item.count * scale, 0);
  // Une colonne moins remplie que les autres est centrée.
  let y = (height - used - NODE_GAP * (items.length - 1)) / 2;
  return items.map((item) => {
    const node: FlowNode = { ...item, column, x, y, height: item.count * scale };
    y += node.height + NODE_GAP;
    return node;
  });
}

function ribbon(x1: number, y1: number, x2: number, y2: number, t: number): string {
  const mx = (x1 + x2) / 2;
  return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2} L ${x2} ${y2 + t} C ${mx} ${y2 + t}, ${mx} ${y1 + t}, ${x1} ${y1 + t} Z`;
}

/** Résumé des séances vers un diagramme de flux à trois colonnes, à une seule échelle. */
export function buildSessionFlowSankey(
  summary: SessionFlowSummary,
  narrow = false,
): FlowSankeyLayout {
  const { width, height: baseHeight, colX } = SIZES[narrow ? 'narrow' : 'wide'];
  const totalSessions = summary.planned_total + summary.spontaneous_total;
  if (totalSessions <= 0) {
    return {
      width,
      height: baseHeight,
      totalSessions: 0,
      nodes: [],
      links: [],
      hasData: false,
    };
  }

  const items0: Item[] = [
    { id: 'src_planned', label: 'Prévues', count: summary.planned_total, tone: 'plum' },
    { id: 'src_spontaneous', label: 'Spontanées', count: summary.spontaneous_total, tone: 'sky' },
  ];

  const items1: Item[] = [
    { id: 'mid_as_planned', label: 'Comme prévu', count: summary.as_planned, tone: 'mint' },
    { id: 'mid_plus', label: 'Fait plus', count: summary.plus, tone: 'mint' },
    { id: 'mid_plan_b', label: 'Plan B activé', count: summary.plan_b, tone: 'plum' },
    { id: 'mid_adapted', label: 'Adaptées', count: summary.adapted, tone: 'amber' },
    { id: 'mid_rescheduled', label: 'Déplacées', count: summary.rescheduled, tone: 'indigo' },
    { id: 'mid_pending', label: 'En attente', count: summary.pending, tone: 'neutral' },
    { id: 'mid_rest', label: 'Repos choisi', count: summary.rest, tone: 'slate' },
    { id: 'mid_cancelled', label: 'Annulées', count: summary.cancelled, tone: 'coral' },
    {
      id: 'mid_spontaneous',
      label: 'Hors planning',
      count: summary.spontaneous_total,
      tone: 'sky',
    },
  ];

  const inProgressCount = summary.rescheduled + summary.pending;
  const items2: Item[] = [
    { id: 'out_completed', label: 'Réalisées', count: summary.completed_total, tone: 'mint' },
    {
      id: 'out_in_progress',
      label: 'En attente',
      count: inProgressCount,
      tone: 'neutral',
    },
    { id: 'out_rest', label: 'Repos choisi', count: summary.rest, tone: 'slate' },
    { id: 'out_cancelled', label: 'Annulées', count: summary.cancelled, tone: 'coral' },
  ];

  const columns = [items0, items1, items2].map((items) => items.filter((i) => i.count > 0));
  // Beaucoup d'étapes : le schéma s'allonge pour que chacune garde sa zone de toucher.
  const height = Math.max(baseHeight, HIT * Math.max(...columns.map((items) => items.length)));
  // Une seule échelle pour tout le schéma : l'épaisseur se compare d'une colonne à l'autre.
  const scale = Math.min(
    ...columns.map(
      (items) =>
        (height - 2 * PAD - NODE_GAP * Math.max(0, items.length - 1)) /
        Math.max(
          1,
          items.reduce((sum, item) => sum + item.count, 0),
        ),
    ),
  );

  const nodes = columns.flatMap((items, column) =>
    layoutColumn(items, column as 0 | 1 | 2, colX[column] ?? 0, height, scale),
  );
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const rawEdges: Array<{ from: string; to: string; count: number; tone: FlowTone }> = [
    { from: 'src_planned', to: 'mid_as_planned', count: summary.as_planned, tone: 'mint' },
    { from: 'src_planned', to: 'mid_plus', count: summary.plus, tone: 'mint' },
    { from: 'src_planned', to: 'mid_plan_b', count: summary.plan_b, tone: 'plum' },
    { from: 'src_planned', to: 'mid_adapted', count: summary.adapted, tone: 'amber' },
    { from: 'src_planned', to: 'mid_rescheduled', count: summary.rescheduled, tone: 'indigo' },
    { from: 'src_planned', to: 'mid_pending', count: summary.pending, tone: 'neutral' },
    { from: 'src_planned', to: 'mid_rest', count: summary.rest, tone: 'slate' },
    { from: 'src_planned', to: 'mid_cancelled', count: summary.cancelled, tone: 'coral' },
    {
      from: 'src_spontaneous',
      to: 'mid_spontaneous',
      count: summary.spontaneous_total,
      tone: 'sky',
    },
    { from: 'mid_as_planned', to: 'out_completed', count: summary.as_planned, tone: 'mint' },
    { from: 'mid_plus', to: 'out_completed', count: summary.plus, tone: 'mint' },
    { from: 'mid_plan_b', to: 'out_completed', count: summary.plan_b, tone: 'plum' },
    { from: 'mid_adapted', to: 'out_completed', count: summary.adapted, tone: 'amber' },
    { from: 'mid_spontaneous', to: 'out_completed', count: summary.spontaneous_total, tone: 'sky' },
    { from: 'mid_rescheduled', to: 'out_in_progress', count: summary.rescheduled, tone: 'indigo' },
    { from: 'mid_pending', to: 'out_in_progress', count: summary.pending, tone: 'neutral' },
    { from: 'mid_rest', to: 'out_rest', count: summary.rest, tone: 'slate' },
    { from: 'mid_cancelled', to: 'out_cancelled', count: summary.cancelled, tone: 'coral' },
  ];

  // Les rubans s'empilent le long de chaque étape, sans se croiser au départ.
  const outAt = new Map(nodes.map((n) => [n.id, n.y]));
  const inAt = new Map(outAt);
  const links: FlowLink[] = [];
  for (const edge of rawEdges) {
    if (edge.count <= 0) continue;
    const fromNode = byId.get(edge.from);
    const toNode = byId.get(edge.to);
    if (!fromNode || !toNode) continue;
    const thickness = edge.count * scale;
    const y1 = outAt.get(edge.from) ?? fromNode.y;
    const y2 = inAt.get(edge.to) ?? toNode.y;
    outAt.set(edge.from, y1 + thickness);
    inAt.set(edge.to, y2 + thickness);
    links.push({
      id: `${edge.from}->${edge.to}`,
      from: edge.from,
      to: edge.to,
      count: edge.count,
      tone: edge.tone,
      d: ribbon(fromNode.x + NODE_WIDTH, y1, toNode.x, y2, thickness),
      thickness,
    });
  }

  return {
    width,
    height,
    totalSessions,
    nodes,
    links,
    hasData: true,
  };
}

/**
 * Zones de toucher des étapes : au moins 44 px de haut, sans chevauchement dans une colonne,
 * au plus près de la barre qu'elles commandent.
 */
export function hitBands(
  nodes: readonly FlowNode[],
  height: number,
): Map<string, { y: number; height: number }> {
  const bands = new Map<string, { y: number; height: number }>();
  for (const column of [0, 1, 2] as const) {
    const list = nodes.filter((node) => node.column === column).sort((a, b) => a.y - b.y);
    const min = Math.min(HIT, height / Math.max(1, list.length));
    // Si tout ne tient pas, les grandes zones cèdent la place : leur barre reste touchable.
    const extra = list.reduce((sum, node) => sum + Math.max(0, node.height - min), 0);
    const ratio = extra > 0 ? Math.min(1, (height - min * list.length) / extra) : 1;
    const placed = list.map((node) => {
      const h = min + Math.max(0, node.height - min) * ratio;
      return { id: node.id, y: node.y + node.height / 2 - h / 2, height: h };
    });
    // Vers le bas, puis vers le haut : chaque zone pousse la suivante, puis tout rentre dans le cadre.
    let floor = 0;
    for (const band of placed) {
      band.y = Math.max(band.y, floor);
      floor = band.y + band.height;
    }
    let ceiling = height;
    for (const band of [...placed].reverse()) {
      band.y = Math.min(band.y, ceiling - band.height);
      ceiling = band.y;
    }
    for (const { id, ...band } of placed) bands.set(id, band);
  }
  return bands;
}
