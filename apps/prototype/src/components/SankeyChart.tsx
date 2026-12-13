import { useEffect, useId, useState, type JSX } from 'react';
import { Button, StatusBadge } from '@myrte/ui';
import type { SankeyFlowSummary, SankeyOutcomeId } from '../analytics/bilan-metrics';
import type { ViewportMode } from '../state/prototype-state';
import {
  SANKEY_OUTCOME_META,
  buildSessionSankeyLayout,
  computeD3SankeyLayout,
  type ComputedSankeyLayout,
  type SankeyRawLink,
  type SankeyRawNode,
} from '../utils/sankey-layout';

export interface SankeyChartProps {
  summary: SankeyFlowSummary;
  viewportMode: ViewportMode;
  selectedOutcome: SankeyOutcomeId | null;
  onSelectOutcome: (id: SankeyOutcomeId | null) => void;
}

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h <= 0) return `${m} min`;
  return `${h}h${m.toString().padStart(2, '0')}`;
}

const SVG_W = 700;
const SVG_H = 290;

interface D3SankeySvgCanvasProps {
  layout: ComputedSankeyLayout;
  selectedOutcome: SankeyOutcomeId | null;
  onSelectOutcome: (id: SankeyOutcomeId | null) => void;
  ariaLabel: string;
}

function D3SankeySvgCanvas({
  layout,
  selectedOutcome,
  onSelectOutcome,
  ariaLabel,
}: D3SankeySvgCanvasProps): JSX.Element {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredLinkId, setHoveredLinkId] = useState<string | null>(null);
  const gradPrefix = useId().replaceAll(':', '');

  const col0Nodes = layout.nodes.filter((n) => n.column === 0);
  const col1Nodes = layout.nodes.filter((n) => n.column === 1).toSorted((a, b) => a.y0 - b.y0);
  const col2Nodes = layout.nodes.filter((n) => n.column === 2);

  const col0X = col0Nodes[0] ? (col0Nodes[0].x0 + col0Nodes[0].x1) / 2 : 131;
  const col1X = col1Nodes[0] ? (col1Nodes[0].x0 + col1Nodes[0].x1) / 2 : 322;
  const col2X = col2Nodes[0] ? (col2Nodes[0].x0 + col2Nodes[0].x1) / 2 : 517;

  const toggleOutcome = (id: SankeyOutcomeId): void => {
    onSelectOutcome(selectedOutcome === id ? null : id);
  };

  return (
    <div className="proto-sankey-svg-wrap">
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="proto-sankey-svg"
        role="group"
        aria-label={ariaLabel}
      >
        <defs>
          {layout.links.map((link) => (
            <linearGradient
              key={link.id}
              id={`${gradPrefix}-${link.id}`}
              gradientUnits="userSpaceOnUse"
              x1={link.sourceX1}
              x2={link.targetX0}
            >
              <stop offset="0%" stopColor={link.colorVar} />
              <stop offset="100%" stopColor={link.targetColorVar} />
            </linearGradient>
          ))}
        </defs>

        <text
          x={col0X}
          y={18}
          textAnchor="middle"
          fill="var(--color-text-muted)"
          fontSize="11"
          fontWeight="600"
        >
          1. Programme ({layout.totalValue})
        </text>
        <text
          x={col1X}
          y={18}
          textAnchor="middle"
          fill="var(--color-text-muted)"
          fontSize="11"
          fontWeight="600"
        >
          2. Contexte
        </text>
        <text
          x={col2X + 8}
          y={18}
          textAnchor="start"
          fill="var(--color-text-muted)"
          fontSize="11"
          fontWeight="600"
        >
          3. Issue réelle
        </text>

        {/* Computed d3-sankey Bezier ribbons */}
        <g aria-hidden="true">
          {layout.links.map((link) => {
            const isSelectedOutcome =
              selectedOutcome !== null && link.outcomeId === selectedOutcome;
            const anyFilterActive =
              selectedOutcome !== null || hoveredNodeId !== null || hoveredLinkId !== null;
            const matchesFilter =
              (selectedOutcome !== null && isSelectedOutcome) ||
              (hoveredNodeId !== null &&
                (hoveredNodeId === link.sourceId || hoveredNodeId === link.targetId)) ||
              hoveredLinkId === link.id;

            const opacity = anyFilterActive ? (matchesFilter ? 0.62 : 0.14) : 0.34;

            return (
              <path
                key={link.id}
                d={link.pathD}
                fill="none"
                stroke={`url(#${gradPrefix}-${link.id})`}
                strokeWidth={Math.max(2.5, link.width)}
                strokeOpacity={opacity}
                className="proto-sankey-ribbon"
                onMouseEnter={() => setHoveredLinkId(link.id)}
                onMouseLeave={() => setHoveredLinkId(null)}
                onClick={link.outcomeId ? () => toggleOutcome(link.outcomeId!) : undefined}
                style={{ cursor: link.outcomeId ? 'pointer' : 'default' }}
              >
                <title>
                  {link.value} {link.value > 1 ? 'séances' : 'séance'}
                </title>
              </path>
            );
          })}
        </g>

        {/* Computed d3-sankey node rectangles & non-overlapping labels */}
        {layout.nodes.map((node) => {
          const midY = (node.y0 + node.y1) / 2;
          const nodeH = Math.max(8, node.y1 - node.y0);
          const isOutcome = node.column === 2 && Boolean(node.outcomeId);
          const isSelected = isOutcome && selectedOutcome === node.outcomeId;
          const isDimmed = isOutcome && selectedOutcome !== null && !isSelected;

          if (node.column === 1) {
            const isTop = col1Nodes[0]?.id === node.id;
            const labelY = isTop ? Math.max(36, node.y0 - 8) : Math.min(SVG_H - 12, node.y1 + 15);
            return (
              <g
                key={node.id}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId(null)}
              >
                <rect
                  x={node.x0}
                  y={node.y0}
                  width={Math.max(10, node.x1 - node.x0)}
                  height={nodeH}
                  rx={5}
                  fill={node.colorVar}
                />
                <text
                  x={(node.x0 + node.x1) / 2}
                  y={labelY}
                  textAnchor="middle"
                  fill="var(--color-text-primary)"
                  fontSize="12"
                  fontWeight="700"
                  className="myrte-tabular"
                >
                  {node.label} ({node.value})
                </text>
              </g>
            );
          }

          if (node.column === 0) {
            return (
              <g
                key={node.id}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId(null)}
              >
                <rect
                  x={node.x0}
                  y={node.y0}
                  width={Math.max(10, node.x1 - node.x0)}
                  height={nodeH}
                  rx={5}
                  fill={node.colorVar}
                />
                <text
                  x={node.x0 - 10}
                  y={midY - 2}
                  textAnchor="end"
                  fill="var(--color-text-primary)"
                  fontSize="12.5"
                  fontWeight="700"
                  className="myrte-tabular"
                >
                  {node.value} {node.label}
                </text>
                {node.sublabel ? (
                  <text
                    x={node.x0 - 10}
                    y={midY + 13}
                    textAnchor="end"
                    fill="var(--color-text-muted)"
                    fontSize="11"
                  >
                    {node.sublabel}
                  </text>
                ) : null}
              </g>
            );
          }

          return (
            <g
              key={node.id}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={`Filtrer ${node.label} : ${node.value} séances`}
              data-myrte-screen="Onglet 4 : Bilan"
              data-myrte-type="sankey-ribbon"
              data-myrte-label={`Ruban ${node.label}`}
              className="proto-sankey-node"
              style={{ opacity: isDimmed ? 0.38 : 1 }}
              onMouseEnter={() => setHoveredNodeId(node.id)}
              onMouseLeave={() => setHoveredNodeId(null)}
              onClick={() => node.outcomeId && toggleOutcome(node.outcomeId)}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && node.outcomeId) {
                  e.preventDefault();
                  toggleOutcome(node.outcomeId);
                }
              }}
            >
              <rect
                x={node.x0 - 2}
                y={Math.min(node.y0 - 3, midY - 16)}
                width={SVG_W - node.x0 - 4}
                height={Math.max(32, nodeH + 6)}
                rx={8}
                fill={isSelected ? 'var(--color-brand-soft)' : 'transparent'}
                stroke={isSelected ? node.colorVar : 'transparent'}
                strokeWidth={1.2}
              />
              <rect
                x={node.x0}
                y={node.y0}
                width={Math.max(10, node.x1 - node.x0)}
                height={nodeH}
                rx={5}
                fill={node.colorVar}
              />
              <text
                x={node.x1 + 10}
                y={midY + 4}
                textAnchor="start"
                fill="var(--color-text-primary)"
                fontSize="12"
                fontWeight={isSelected ? '700' : '600'}
              >
                {node.label}
              </text>
              <text
                x={SVG_W - 14}
                y={midY + 4}
                textAnchor="end"
                fill={node.colorVar}
                fontSize="12.5"
                fontWeight="700"
                className="myrte-tabular"
              >
                {node.value}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function SankeyChart({
  summary,
  viewportMode,
  selectedOutcome,
  onSelectOutcome,
}: SankeyChartProps): JSX.Element {
  const total = Math.max(1, summary.initialPlannedCount + summary.bonusCount);
  const layout = buildSessionSankeyLayout(summary, {
    width: SVG_W,
    height: SVG_H,
    extent: [
      [124, 48],
      [SVG_W - 180, SVG_H - 40],
    ],
    nodeWidth: 14,
    nodePadding: 18,
  });

  const toggleOutcome = (id: SankeyOutcomeId): void => {
    onSelectOutcome(selectedOutcome === id ? null : id);
  };

  const leadText =
    summary.obstacleSlotCount > 0
      ? `${summary.savedFromObstacleCount} / ${summary.obstacleSlotCount} imprévus préservés (${summary.savedFromObstaclePct} %) · ${formatDuration(summary.adaptedTotalMinutes)} maintenues`
      : 'Aucun imprévu sur la période';

  return (
    <div className="proto-stack">
      <p className="proto-sankey-lead">{leadText}</p>

      {viewportMode === 'mobile' ? (
        <div
          className="proto-sankey-mobile"
          data-myrte-screen="Onglet 4 : Bilan"
          data-myrte-type="chart"
          data-myrte-label="Sankey mobile compact"
        >
          <div className="proto-sankey-mobile__row">
            <strong>1. Programme prévu</strong>
            <span className="myrte-tabular">
              {summary.initialPlannedCount} prévues · +{summary.bonusCount} bonus
            </span>
          </div>
          <div className="proto-sankey-mobile__row">
            <strong>2. Contexte de semaine</strong>
            <span className="myrte-tabular">
              {summary.normalSlotCount} sans obstacle · {summary.obstacleSlotCount} imprévus
            </span>
          </div>
          <div className="proto-sankey-mobile__outcomes">
            {SANKEY_OUTCOME_META.map((meta) => {
              const bucket = summary.outcomes[meta.id];
              const pct = Math.round((bucket.count / total) * 100);
              return (
                <button
                  key={meta.id}
                  type="button"
                  className={`proto-sankey-pill ${selectedOutcome === meta.id ? 'proto-sankey-pill--active' : ''}`.trim()}
                  data-myrte-screen="Onglet 4 : Bilan"
                  data-myrte-type="sankey-ribbon"
                  data-myrte-label={`Ruban ${meta.shortLabel}`}
                  onClick={() => toggleOutcome(meta.id)}
                >
                  <div className="proto-inline-between">
                    <StatusBadge tone={meta.badgeTone}>{meta.shortLabel}</StatusBadge>
                    <strong className="myrte-tabular">
                      {bucket.count} ({pct} %)
                    </strong>
                  </div>
                  <div className="proto-progress-track proto-mt-2">
                    <div
                      className="proto-progress-fill"
                      style={{ width: `${Math.max(4, pct)}%`, background: meta.colorVar }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <D3SankeySvgCanvas
          layout={layout}
          selectedOutcome={selectedOutcome}
          onSelectOutcome={onSelectOutcome}
          ariaLabel="Diagramme de flux interactif : Programme vers Contexte vers Issue réelle"
        />
      )}

      <div
        className={`proto-collapse ${selectedOutcome !== null ? 'proto-collapse--open' : ''}`.trim()}
        aria-hidden={selectedOutcome === null}
      >
        <div className="proto-collapse__inner">
          {selectedOutcome ? (
            <div className="proto-drawer">
              <div className="proto-inline-between">
                <strong>
                  Détail · {summary.outcomes[selectedOutcome].label} (
                  {summary.outcomes[selectedOutcome].count})
                </strong>
                <Button variant="ghost" size="sm" onClick={() => onSelectOutcome(null)}>
                  Tout afficher
                </Button>
              </div>
              {summary.outcomes[selectedOutcome].sessions.length === 0 ? (
                <p className="proto-card-text">
                  Aucune séance dans cette catégorie sur la période.
                </p>
              ) : (
                <ul className="proto-clean-list">
                  {summary.outcomes[selectedOutcome].sessions.map((s) => (
                    <li key={s.id} className="proto-inline-between">
                      <span>
                        <strong>{s.dayLabel}</strong> · {s.title} ({s.sportLabel})
                      </span>
                      <span className="myrte-tabular proto-history-meta">
                        {s.actualMinutes} min{s.actualKm > 0 ? ` · ${s.actualKm} km` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

const SHOWCASE_NODES: readonly SankeyRawNode[] = [
  {
    id: 'orig_planned',
    label: 'Prévues',
    sublabel: 'Contrat 4 sem.',
    column: 0,
    colorVar: 'var(--color-brand)',
  },
  {
    id: 'orig_bonus',
    label: 'Bonus',
    sublabel: 'Spontanée',
    column: 0,
    colorVar: 'var(--color-info)',
  },
  { id: 'ctx_smooth', label: 'Sans obstacle', column: 1, colorVar: 'var(--color-success)' },
  { id: 'ctx_obstacle', label: 'Imprévus', column: 1, colorVar: 'var(--color-warning)' },
  {
    id: 'out_maintained',
    label: 'Maintenues',
    column: 2,
    colorVar: 'var(--color-success)',
    outcomeId: 'maintained',
  },
  {
    id: 'out_plan_b_rescheduled',
    label: 'Plan B / Décalées',
    column: 2,
    colorVar: 'var(--color-info)',
    outcomeId: 'plan_b_rescheduled',
  },
  {
    id: 'out_adapted',
    label: 'Adaptées',
    column: 2,
    colorVar: 'var(--color-warning)',
    outcomeId: 'adapted',
  },
  {
    id: 'out_rest',
    label: 'Repos choisi',
    column: 2,
    colorVar: 'var(--color-text-muted)',
    outcomeId: 'rest',
  },
  {
    id: 'out_cancelled',
    label: 'Annulées',
    column: 2,
    colorVar: 'var(--color-danger)',
    outcomeId: 'cancelled',
  },
];

const SHOWCASE_LINKS: readonly SankeyRawLink[] = [
  {
    id: 'sc-p-s',
    source: 'orig_planned',
    target: 'ctx_smooth',
    value: 6,
    colorVar: 'var(--color-brand)',
    targetColorVar: 'var(--color-success)',
  },
  {
    id: 'sc-b-s',
    source: 'orig_bonus',
    target: 'ctx_smooth',
    value: 1,
    colorVar: 'var(--color-info)',
    targetColorVar: 'var(--color-success)',
  },
  {
    id: 'sc-p-o',
    source: 'orig_planned',
    target: 'ctx_obstacle',
    value: 5,
    colorVar: 'var(--color-brand)',
    targetColorVar: 'var(--color-warning)',
  },
  {
    id: 'sc-s-m',
    source: 'ctx_smooth',
    target: 'out_maintained',
    value: 7,
    outcomeId: 'maintained',
    colorVar: 'var(--color-success)',
    targetColorVar: 'var(--color-success)',
  },
  {
    id: 'sc-o-pb',
    source: 'ctx_obstacle',
    target: 'out_plan_b_rescheduled',
    value: 2,
    outcomeId: 'plan_b_rescheduled',
    colorVar: 'var(--color-warning)',
    targetColorVar: 'var(--color-info)',
  },
  {
    id: 'sc-o-ad',
    source: 'ctx_obstacle',
    target: 'out_adapted',
    value: 1,
    outcomeId: 'adapted',
    colorVar: 'var(--color-warning)',
    targetColorVar: 'var(--color-warning)',
  },
  {
    id: 'sc-o-re',
    source: 'ctx_obstacle',
    target: 'out_rest',
    value: 1,
    outcomeId: 'rest',
    colorVar: 'var(--color-warning)',
    targetColorVar: 'var(--color-text-muted)',
  },
  {
    id: 'sc-o-ca',
    source: 'ctx_obstacle',
    target: 'out_cancelled',
    value: 1,
    outcomeId: 'cancelled',
    colorVar: 'var(--color-warning)',
    targetColorVar: 'var(--color-danger)',
  },
];

export interface ShowcaseD3SankeyProps {
  selectedOutcome: SankeyOutcomeId | null;
  onSelectOutcome: (id: SankeyOutcomeId | null) => void;
}

const SHOWCASE_MOBILE_ROWS: readonly {
  id: SankeyOutcomeId;
  label: string;
  count: number;
  tone: 'success' | 'info' | 'warning' | 'neutral' | 'danger';
  colorVar: string;
}[] = [
  {
    id: 'maintained',
    label: 'Maintenues',
    count: 7,
    tone: 'success',
    colorVar: 'var(--color-success)',
  },
  {
    id: 'plan_b_rescheduled',
    label: 'Plan B / décalées',
    count: 2,
    tone: 'info',
    colorVar: 'var(--color-info)',
  },
  { id: 'adapted', label: 'Adaptées', count: 1, tone: 'warning', colorVar: 'var(--color-warning)' },
  {
    id: 'rest',
    label: 'Repos choisi',
    count: 1,
    tone: 'neutral',
    colorVar: 'var(--color-text-muted)',
  },
  { id: 'cancelled', label: 'Annulées', count: 1, tone: 'danger', colorVar: 'var(--color-danger)' },
];

export function ShowcaseD3Sankey({
  selectedOutcome,
  onSelectOutcome,
}: ShowcaseD3SankeyProps): JSX.Element {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(max-width: 767px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(max-width: 767px)');
    const onChange = (e: MediaQueryListEvent): void => setIsMobile(e.matches);
    setIsMobile(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  if (isMobile) {
    const total = 12;
    return (
      <div className="proto-sankey-mobile" aria-label="Lecture du mois sur 12 séances">
        <div className="proto-sankey-mobile__row">
          <div className="proto-sankey-mobile__step">
            <span className="proto-eyebrow">1. Programme</span>
            <strong className="myrte-tabular">11 prévues + 1 spontanée</strong>
          </div>
          <div className="proto-sankey-mobile__step">
            <span className="proto-eyebrow">2. Contexte</span>
            <strong className="myrte-tabular">7 fluides · 5 imprévus</strong>
          </div>
        </div>
        <div className="proto-sankey-mobile__outcomes">
          {SHOWCASE_MOBILE_ROWS.map((row) => {
            const pct = Math.round((row.count / total) * 100);
            const isSelected = selectedOutcome === row.id;
            return (
              <button
                key={row.id}
                type="button"
                className={`proto-sankey-pill ${isSelected ? 'proto-sankey-pill--active' : ''}`.trim()}
                onClick={() => onSelectOutcome(isSelected ? null : row.id)}
              >
                <div className="proto-inline-between">
                  <StatusBadge tone={row.tone}>{row.label}</StatusBadge>
                  <strong className="myrte-tabular">
                    {row.count} ({pct} %)
                  </strong>
                </div>
                <div className="proto-progress-track proto-mt-2">
                  <div
                    className="proto-progress-fill"
                    style={{ width: `${Math.max(6, pct)}%`, background: row.colorVar }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const layout = computeD3SankeyLayout(SHOWCASE_NODES, SHOWCASE_LINKS, {
    width: SVG_W,
    height: SVG_H,
    extent: [
      [124, 48],
      [SVG_W - 180, SVG_H - 40],
    ],
    nodeWidth: 14,
    nodePadding: 18,
  });

  return (
    <D3SankeySvgCanvas
      layout={layout}
      selectedOutcome={selectedOutcome}
      onSelectOutcome={onSelectOutcome}
      ariaLabel="Aperçu interactif du diagramme de flux Myrte"
    />
  );
}
