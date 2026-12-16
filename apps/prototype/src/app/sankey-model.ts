/* Sankey « Du prévu au réel » (CDC §13), mise en page déterministe :
   l'ordre des nœuds est fixé pour qu'aucun ruban ne se croise inutilement
   (Spontanées au-dessus de Prévues, Sans obstacle au-dessus d'Imprévus). */
import { classifySessionOutcome, type SankeyOutcomeId } from '../analytics/bilan-metrics';
import type { SessionRecord } from '../data/cercle-axel-seed';

export type SkNodeId = 'spont' | 'planned' | 'clear' | 'hurdle' | SankeyOutcomeId;
export type SkTone = 'neutral' | 'done' | 'planb' | 'adapted' | 'rest' | 'cancelled';

export interface SkNode {
  id: SkNodeId;
  col: 0 | 1 | 2;
  label: string;
  value: number;
  tone: SkTone;
  x: number;
  y0: number;
  y1: number;
}
export interface SkLink {
  id: string;
  source: SkNodeId;
  target: SkNodeId;
  value: number;
  tone: SkTone;
  width: number;
  path: string;
  sessions: SessionRecord[];
}
export interface SkLayout {
  nodes: SkNode[];
  links: SkLink[];
  total: number;
  width: number;
  height: number;
}

const ORDER: SkNodeId[][] = [
  ['spont', 'planned'],
  ['clear', 'hurdle'],
  ['maintained', 'plan_b_rescheduled', 'adapted', 'rest', 'cancelled'],
];
export const SK_LABEL: Record<SkNodeId, string> = {
  spont: 'Spontanées',
  planned: 'Prévues',
  clear: 'Sans obstacle',
  hurdle: 'Imprévus',
  maintained: 'Faites',
  plan_b_rescheduled: 'Plan B',
  adapted: 'Adaptées',
  rest: 'Repos choisi',
  cancelled: 'Annulées',
};
export const SK_TONE: Record<SkNodeId, SkTone> = {
  spont: 'neutral',
  planned: 'neutral',
  clear: 'neutral',
  hurdle: 'neutral',
  maintained: 'done',
  plan_b_rescheduled: 'planb',
  adapted: 'adapted',
  rest: 'rest',
  cancelled: 'cancelled',
};

export function buildSankey(
  sessions: readonly SessionRecord[],
  dims: {
    width: number;
    height: number;
    nodeW?: number;
    gap?: number;
    padL?: number;
    padR?: number;
    padT?: number;
  },
): SkLayout {
  const { width, height } = dims;
  const nodeW = dims.nodeW ?? 10;
  const gap = dims.gap ?? 14;
  const padL = dims.padL ?? 110;
  const padR = dims.padR ?? 120;
  const padT = dims.padT ?? 28;

  const pairs = new Map<string, SessionRecord[]>();
  const push = (a: SkNodeId, b: SkNodeId, s: SessionRecord): void => {
    const k = `${a}>${b}`;
    pairs.set(k, [...(pairs.get(k) ?? []), s]);
  };
  for (const s of sessions) {
    const outcome = classifySessionOutcome(s);
    if (!outcome) continue;
    const origin: SkNodeId = s.isSpontaneousBonus || !s.inInitialContract ? 'spont' : 'planned';
    const ctx: SkNodeId = s.obstacle === 'none' ? 'clear' : 'hurdle';
    push(origin, ctx, s);
    push(ctx, outcome, s);
  }
  const value = new Map<SkNodeId, number>();
  for (const [k, list] of pairs) {
    const [a, b] = k.split('>') as [SkNodeId, SkNodeId];
    const col = ORDER.findIndex((c) => c.includes(a));
    if (col === 0) value.set(a, (value.get(a) ?? 0) + list.length);
    value.set(b, (value.get(b) ?? 0) + list.length);
  }
  const total = [...ORDER[0]!].reduce((n, id) => n + (value.get(id) ?? 0), 0);
  if (total === 0) return { nodes: [], links: [], total: 0, width, height };

  const innerH = height - padT - 8;
  const maxGaps = Math.max(
    ...ORDER.map((c) => c.filter((id) => (value.get(id) ?? 0) > 0).length - 1),
  );
  const k = (innerH - maxGaps * gap) / total;
  const xs = [padL, (padL + width - padR) / 2 - nodeW / 2, width - padR - nodeW];

  const nodes: SkNode[] = [];
  ORDER.forEach((ids, col) => {
    const present = ids.filter((id) => (value.get(id) ?? 0) > 0);
    const colH =
      present.reduce((n, id) => n + (value.get(id) ?? 0) * k, 0) + (present.length - 1) * gap;
    let y = padT + (innerH - colH) / 2;
    for (const id of present) {
      const v = value.get(id) ?? 0;
      nodes.push({
        id,
        col: col as 0 | 1 | 2,
        label: SK_LABEL[id],
        value: v,
        tone: SK_TONE[id],
        x: xs[col]!,
        y0: y,
        y1: y + v * k,
      });
      y += v * k + gap;
    }
  });
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const rank = (id: SkNodeId): number => ORDER.flat().indexOf(id);

  const raw = [...pairs.entries()].map(([key, list]) => {
    const [source, target] = key.split('>') as [SkNodeId, SkNodeId];
    return { source, target, list };
  });
  const outY = new Map<SkNodeId, number>(nodes.map((n) => [n.id, n.y0]));
  const inY = new Map<SkNodeId, number>(nodes.map((n) => [n.id, n.y0]));
  const srcStart = new Map<string, number>();
  for (const n of nodes) {
    raw
      .filter((l) => l.source === n.id)
      .sort((a, b) => rank(a.target) - rank(b.target))
      .forEach((l) => {
        srcStart.set(`${l.source}>${l.target}`, outY.get(n.id)!);
        outY.set(n.id, outY.get(n.id)! + l.list.length * k);
      });
  }
  const links: SkLink[] = [];
  for (const n of nodes) {
    raw
      .filter((l) => l.target === n.id)
      .sort((a, b) => rank(a.source) - rank(b.source))
      .forEach((l) => {
        const w = l.list.length * k;
        const s = byId.get(l.source)!;
        const ys = srcStart.get(`${l.source}>${l.target}`)! + w / 2;
        const yt = inY.get(n.id)! + w / 2;
        inY.set(n.id, inY.get(n.id)! + w);
        const x0 = s.x + nodeW;
        const x1 = n.x;
        const xm = (x0 + x1) / 2;
        links.push({
          id: `${l.source}>${l.target}`,
          source: l.source,
          target: l.target,
          value: l.list.length,
          tone: n.col === 2 ? n.tone : 'neutral',
          width: Math.max(1.5, w),
          path: `M${x0.toFixed(1)} ${ys.toFixed(1)} C${xm.toFixed(1)} ${ys.toFixed(1)} ${xm.toFixed(1)} ${yt.toFixed(1)} ${x1.toFixed(1)} ${yt.toFixed(1)}`,
          sessions: l.list,
        });
      });
  }
  return { nodes, links, total, width, height };
}

/** Phrase de lecture en langage courant (pas de jargon). */
export function sankeyStory(sessions: readonly SessionRecord[]): string {
  const resolved = sessions.filter((s) => classifySessionOutcome(s));
  const hurdles = resolved.filter((s) => s.obstacle !== 'none');
  const saved = hurdles.filter((s) => {
    const o = classifySessionOutcome(s);
    return o === 'maintained' || o === 'plan_b_rescheduled' || o === 'adapted';
  });
  if (hurdles.length === 0) return `Aucun imprévu ce mois-ci : ${resolved.length} séances notées.`;
  return `${hurdles.length} séances ont croisé un imprévu. ${saved.length} ont quand même eu lieu, sous une autre forme.`;
}
