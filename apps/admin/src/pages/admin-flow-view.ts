import type { AdminGoalTrajectories, AdminGroupSankey } from '@myrte/database';

export type FlowColumn = 0 | 1 | 2;
export type FlowNode = {
  id: string;
  column: FlowColumn;
  label: string;
  value: number;
  x: number;
  y: number;
  height: number;
  tone: string;
};
export type FlowLink = {
  id: string;
  source: string;
  target: string;
  count: number;
  width: number;
  y0: number;
  y1: number;
  x0: number;
  x1: number;
  tone: string;
};
export type FlowLayout = {
  width: number;
  height: number;
  nodes: FlowNode[];
  links: FlowLink[];
  total: number;
};

export const SOURCE_LABEL: Record<string, string> = {
  planned: 'Séances prévues',
  spontaneous: 'Séances spontanées',
};
export const CONTEXT_LABEL: Record<string, string> = {
  normal: 'Créneau normal',
  weather: 'Météo',
  late_work: 'Retard travail',
  fatigue: 'Fatigue ou gêne',
  other: 'Autre',
};
export const OUTCOME_LABEL: Record<string, string> = {
  maintained: 'Maintenues',
  saved: 'Sauvées (plan de secours ou décalées)',
  adapted: 'Adaptées',
  rest: 'Repos choisi',
  cancelled: 'Annulées',
};
/** Couleurs sémantiques du CDC : vert = fait, indigo = décalé, ambre = adapté, ardoise = repos, corail = annulé. */
export const OUTCOME_TONE: Record<string, string> = {
  maintained: 'var(--st-done-fill)',
  saved: 'var(--st-planb)',
  adapted: 'var(--st-adapted-fill)',
  rest: 'var(--st-rest-fill)',
  cancelled: 'var(--st-cancelled)',
};
const NEUTRAL = 'var(--st-rest-fill)';

const COLUMN_ORDER: Record<FlowColumn, string[]> = {
  0: ['planned', 'spontaneous'],
  1: ['normal', 'weather', 'late_work', 'fatigue', 'other'],
  2: ['maintained', 'saved', 'adapted', 'rest', 'cancelled'],
};

function sortKey(column: FlowColumn, key: string): number {
  const i = COLUMN_ORDER[column].indexOf(key);
  return i === -1 ? 99 : i;
}

function labelFor(column: FlowColumn, key: string): string {
  return ({ 0: SOURCE_LABEL, 1: CONTEXT_LABEL, 2: OUTCOME_LABEL } as const)[column][key] ?? key;
}

/** Positions des nœuds et des flux d'un Sankey à trois colonnes, hauteurs proportionnelles aux effectifs. */
export function buildFlowLayout(
  sankey: Pick<AdminGroupSankey, 'sessions' | 'source_to_context' | 'context_to_outcome'>,
  size = { width: 720, height: 340, nodeWidth: 14, gap: 12 },
): FlowLayout {
  const { width, height, nodeWidth, gap } = size;
  const total = sankey.sessions;
  const flows: Array<{ source: string; target: string; count: number }> = [
    ...sankey.source_to_context.map((f) => ({
      source: `0:${f.source}`,
      target: `1:${f.context}`,
      count: f.count,
    })),
    ...sankey.context_to_outcome.map((f) => ({
      source: `1:${f.context}`,
      target: `2:${f.outcome}`,
      count: f.count,
    })),
  ].filter((f) => f.count > 0);

  const value = new Map<string, number>();
  for (const f of flows) {
    if (f.source.startsWith('0:')) value.set(f.source, (value.get(f.source) ?? 0) + f.count);
    value.set(f.target, (value.get(f.target) ?? 0) + f.count);
  }
  const ids = [...value.keys()];
  const columnX = (c: FlowColumn) => (c * (width - nodeWidth)) / 2;
  const nodes: FlowNode[] = [];
  let scale = 0;
  for (const c of [0, 1, 2] as FlowColumn[]) {
    const inColumn = ids.filter((id) => id.startsWith(`${c}:`));
    const sum = inColumn.reduce((n, id) => n + value.get(id)!, 0);
    const available = height - gap * Math.max(0, inColumn.length - 1);
    if (sum > 0) scale = scale === 0 ? available / sum : Math.min(scale, available / sum);
  }
  for (const c of [0, 1, 2] as FlowColumn[]) {
    const inColumn = ids
      .filter((id) => id.startsWith(`${c}:`))
      .sort((a, b) => sortKey(c, a.slice(2)) - sortKey(c, b.slice(2)));
    let y = 0;
    for (const id of inColumn) {
      const key = id.slice(2);
      const h = value.get(id)! * scale;
      nodes.push({
        id,
        column: c,
        label: labelFor(c, key),
        value: value.get(id)!,
        x: columnX(c),
        y,
        height: h,
        tone: c === 2 ? (OUTCOME_TONE[key] ?? NEUTRAL) : NEUTRAL,
      });
      y += h + gap;
    }
  }
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const outOffset = new Map<string, number>();
  const inOffset = new Map<string, number>();
  const ordered = [...flows].sort(
    (a, b) =>
      sortKey(Number(a.target[0]) as FlowColumn, a.target.slice(2)) -
      sortKey(Number(b.target[0]) as FlowColumn, b.target.slice(2)),
  );
  const links: FlowLink[] = ordered.map((f) => {
    const s = byId.get(f.source)!;
    const t = byId.get(f.target)!;
    const w = f.count * scale;
    const y0 = s.y + (outOffset.get(s.id) ?? 0);
    const y1 = t.y + (inOffset.get(t.id) ?? 0);
    outOffset.set(s.id, (outOffset.get(s.id) ?? 0) + w);
    inOffset.set(t.id, (inOffset.get(t.id) ?? 0) + w);
    return {
      id: `${f.source}>${f.target}`,
      source: f.source,
      target: f.target,
      count: f.count,
      width: w,
      x0: s.x + nodeWidth,
      x1: t.x,
      y0: y0 + w / 2,
      y1: y1 + w / 2,
      tone: t.column === 2 ? t.tone : NEUTRAL,
    };
  });
  return { width, height, nodes, links, total };
}

export function linkPath(l: FlowLink): string {
  const mid = (l.x0 + l.x1) / 2;
  return `M${l.x0},${l.y0} C${mid},${l.y0} ${mid},${l.y1} ${l.x1},${l.y1}`;
}

/** Part de l'ensemble des séances, en pourcentage entier. */
export function sharePct(count: number, total: number): number {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

/** Dernière échéance tracée (J28) : les relevés plus tardifs sont hors de l'axe. */
export const CURVE_LAST_DAY = 28;

export type CurvePoint = { day: number; mean: number; n: number };

/** Moyenne par échéance (J0, J14, J28) de la série « repère sur 10 », avec l'effectif de chaque point. */
export function meanCurve(
  goals: Pick<AdminGoalTrajectories, 'series'>,
  category: 'wellbeing' | 'sport_cap' = 'wellbeing',
): CurvePoint[] {
  const byDay = new Map<number, number[]>();
  for (const s of goals.series) {
    if (s.category !== category) continue;
    for (const p of s.points) {
      if (p.day > CURVE_LAST_DAY) continue;
      byDay.set(p.day, [...(byDay.get(p.day) ?? []), p.value]);
    }
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => a - b)
    .map(([day, values]) => ({
      day,
      n: values.length,
      mean: Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10,
    }));
}
