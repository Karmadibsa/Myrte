/* Schéma « Du prévu au réel » de la vitrine et de la vue chercheur. */
import { useLayoutEffect, useMemo, useRef, useState, type JSX } from 'react';
import type { SessionRecord } from '../data/cercle-axel-seed';
import { useMyrte } from './model';
import { SK_LABEL, buildSankey, type SkLayout, type SkNodeId } from './sankey-model';

/* Le schéma se calcule à la largeur réelle de son conteneur : le texte reste à 13 px,
   du téléphone (colonnes serrées, marges réduites) au grand écran. */
export function SankeySvg({
  sessions,
  active,
  onPick,
}: {
  sessions: readonly SessionRecord[];
  active: SkNodeId | null;
  onPick: (id: SkNodeId | null) => void;
}): JSX.Element {
  const { emit } = useMyrte();
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.round(Math.min(880, e!.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const narrow = w < 560;
  const layout = useMemo(
    () =>
      buildSankey(
        sessions,
        narrow
          ? { width: Math.max(300, w), height: 330, padL: 82, padR: 104 }
          : { width: w, height: Math.round(Math.min(360, w * 0.42)) },
      ),
    [sessions, w, narrow],
  );
  return (
    <div className="sk-wrap" ref={box}>
      {layout.nodes.length ? (
        <SankeyDraw layout={layout} active={active} onPick={onPick} emit={emit} />
      ) : (
        <p className="empty">Pas encore de séance notée ce mois-ci.</p>
      )}
    </div>
  );
}

function SankeyDraw({
  layout,
  active,
  onPick,
  emit,
}: {
  layout: SkLayout;
  active: SkNodeId | null;
  onPick: (id: SkNodeId | null) => void;
  emit: (e: 'sankey.filter', d?: string) => void;
}): JSX.Element {
  const H = layout.height;
  const steps = [
    { x: layout.nodes.find((n) => n.col === 0)!.x, t: 'Prévu' },
    { x: layout.nodes.find((n) => n.col === 1)!.x, t: 'Jour J' },
    { x: layout.nodes.find((n) => n.col === 2)!.x, t: 'Résultat' },
  ];
  const pick = (id: SkNodeId): void => {
    onPick(active === id ? null : id);
    emit('sankey.filter', id);
  };
  return (
    <svg
      className="sankey"
      viewBox={`0 0 ${layout.width} ${H + 52}`}
      role="group"
      aria-label="Schéma du prévu au réel"
    >
      {layout.links.map((l, i) => {
        const on = !active || l.target === active || l.source === active;
        return (
          <path
            key={l.id}
            className={`sk-link t-${l.tone}${on ? '' : ' dim'}`}
            d={l.path}
            strokeWidth={l.width}
            style={{ ['--i' as string]: i }}
            onClick={() => pick(l.target)}
          >
            <title>{`${SK_LABEL[l.source]} → ${SK_LABEL[l.target]} : ${l.value} séance${l.value > 1 ? 's' : ''}`}</title>
          </path>
        );
      })}
      {layout.nodes.map((n) => {
        const tx = n.col === 0 ? n.x - 8 : n.col === 2 ? n.x + 18 : n.x + 5;
        const ty = n.col === 1 ? n.y0 - 8 : (n.y0 + n.y1) / 2 + 5;
        const anchor = n.col === 0 ? 'end' : n.col === 2 ? 'start' : 'middle';
        return (
          <g key={n.id}>
            <rect
              className={`sk-node t-${n.tone}`}
              x={n.x}
              y={n.y0}
              width={10}
              height={Math.max(3, n.y1 - n.y0)}
              rx={4}
            />
            <text className="sk-label" x={tx} y={ty} textAnchor={anchor}>
              {n.label} <tspan className="sk-num">{n.value}</tspan>
            </text>
            <rect
              className="sk-hit"
              x={n.col === 0 ? n.x - 80 : n.x - 6}
              y={n.y0 - 6}
              width={n.col === 1 ? 22 : 96}
              height={Math.max(44, n.y1 - n.y0 + 12)}
              role="button"
              tabIndex={0}
              aria-pressed={active === n.id}
              aria-label={`${n.label} : ${n.value} séance${n.value > 1 ? 's' : ''}. Afficher la liste`}
              onClick={() => pick(n.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  pick(n.id);
                }
              }}
            />
          </g>
        );
      })}
      {steps.map((s, i) => (
        <g key={s.t} transform={`translate(${s.x + 5} ${H + 18})`}>
          <circle className="sk-dot" cx="0" cy="0" r="9" />
          <text className="sk-n" x="0" y="4" textAnchor="middle">
            {i + 1}
          </text>
          <text className="sk-step" x="0" y="26" textAnchor="middle">
            {s.t}
          </text>
        </g>
      ))}
    </svg>
  );
}
