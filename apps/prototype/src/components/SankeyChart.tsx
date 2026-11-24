import type { JSX } from 'react';
import { Button, StatusBadge } from '@myrte/ui';
import type { SankeyFlowSummary, SankeyOutcomeId } from '../analytics/bilan-metrics';
import type { ViewportMode } from '../state/prototype-state';

export interface SankeyChartProps {
  summary: SankeyFlowSummary;
  viewportMode: ViewportMode;
  selectedOutcome: SankeyOutcomeId | null;
  onSelectOutcome: (id: SankeyOutcomeId | null) => void;
}

interface OutcomeVisualMeta {
  id: SankeyOutcomeId;
  shortLabel: string;
  colorVar: string;
  badgeTone: 'success' | 'info' | 'warning' | 'neutral' | 'danger';
}

const OUTCOME_VISUALS: readonly OutcomeVisualMeta[] = [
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

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h <= 0) return `${m} min`;
  return `${h}h${m.toString().padStart(2, '0')}`;
}

export function SankeyChart({
  summary,
  viewportMode,
  selectedOutcome,
  onSelectOutcome,
}: SankeyChartProps): JSX.Element {
  const total = Math.max(1, summary.initialPlannedCount + summary.bonusCount);

  const toggleOutcome = (id: SankeyOutcomeId): void => {
    onSelectOutcome(selectedOutcome === id ? null : id);
  };

  const leadText =
    summary.obstacleSlotCount > 0
      ? `${summary.savedFromObstacleCount} / ${summary.obstacleSlotCount} imprévus préservés (${summary.savedFromObstaclePct} %) · ${formatDuration(summary.adaptedTotalMinutes)} maintenues`
      : 'Aucun imprévu sur la période';

  const normalNodeCenterY = 78;
  const obstacleNodeCenterY = 178;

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
            {OUTCOME_VISUALS.map((meta) => {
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
        <div className="proto-sankey-svg-wrap">
          <svg
            viewBox="0 0 720 272"
            className="proto-sankey-svg"
            role="img"
            aria-label="Diagramme de Sankey interactif : Origine vers Contexte vers État final des séances"
          >
            <text
              x="120"
              y="18"
              textAnchor="middle"
              fill="var(--color-text-muted)"
              fontSize="11"
              fontWeight="600"
            >
              1. Programme ({total})
            </text>
            <text
              x="294"
              y="18"
              textAnchor="middle"
              fill="var(--color-text-muted)"
              fontSize="11"
              fontWeight="600"
            >
              2. Conditions
            </text>
            <text
              x="596"
              y="18"
              textAnchor="middle"
              fill="var(--color-text-muted)"
              fontSize="11"
              fontWeight="600"
            >
              3. Issue
            </text>

            {/* Col 1 -> Col 2 continuous ribbons anchored cleanly to Col 2 card left edge x=234 */}
            <path
              d={`M 126 98 C 176 98, 186 ${normalNodeCenterY}, 234 ${normalNodeCenterY}`}
              stroke="var(--color-success)"
              strokeWidth={Math.max(6, Math.round((summary.normalSlotCount / total) * 34))}
              strokeOpacity="0.24"
              fill="none"
            />
            {summary.bonusCount > 0 ? (
              <path
                d={`M 126 214 C 176 214, 186 ${normalNodeCenterY + 14}, 234 ${normalNodeCenterY + 14}`}
                stroke="var(--color-info)"
                strokeWidth={Math.max(4, Math.round((summary.bonusCount / total) * 26))}
                strokeOpacity="0.24"
                fill="none"
              />
            ) : null}
            <path
              d={`M 126 150 C 176 150, 186 ${obstacleNodeCenterY}, 234 ${obstacleNodeCenterY}`}
              stroke="var(--color-warning)"
              strokeWidth={Math.max(6, Math.round((summary.obstacleSlotCount / total) * 34))}
              strokeOpacity="0.26"
              fill="none"
            />

            {/* Col 1 bars & left labels */}
            <rect x="114" y="42" width="12" height="140" rx="5" fill="var(--color-brand)" />
            <text
              x="104"
              y="106"
              textAnchor="end"
              fill="var(--color-text-primary)"
              fontSize="13.5"
              fontWeight="700"
            >
              {summary.initialPlannedCount} prévues
            </text>
            <text x="104" y="123" textAnchor="end" fill="var(--color-text-muted)" fontSize="11">
              Contrat S1–S4
            </text>

            {summary.bonusCount > 0 ? (
              <rect x="114" y="196" width="12" height="36" rx="5" fill="var(--color-info)" />
            ) : null}
            <text
              x="104"
              y="219"
              textAnchor="end"
              fill={summary.bonusCount > 0 ? 'var(--color-info)' : 'var(--color-text-muted)'}
              fontSize="12"
              fontWeight={summary.bonusCount > 0 ? '700' : '500'}
            >
              {summary.bonusCount > 0 ? `+${summary.bonusCount} Bonus` : '0 Bonus'}
            </text>

            {/* Col 2 integrated cards (x=234..354): ribbons exit flush at x=354 */}
            <rect
              x="234"
              y={normalNodeCenterY - 30}
              width="120"
              height="60"
              rx="10"
              fill="var(--color-bg-surface)"
              stroke="var(--color-border-strong)"
              strokeWidth="1.2"
            />
            <rect
              x="241"
              y={normalNodeCenterY - 21}
              width="3.5"
              height="42"
              rx="1.75"
              fill="var(--color-success)"
            />
            <text
              x="253"
              y={normalNodeCenterY - 4}
              fill="var(--color-text-primary)"
              fontSize="13"
              fontWeight="700"
            >
              {summary.normalSlotCount} Normal
            </text>
            <text x="253" y={normalNodeCenterY + 13} fill="var(--color-text-muted)" fontSize="11">
              Sans obstacle
            </text>

            <rect
              x="234"
              y={obstacleNodeCenterY - 30}
              width="120"
              height="60"
              rx="10"
              fill="var(--color-bg-surface)"
              stroke="var(--color-border-strong)"
              strokeWidth="1.2"
            />
            <rect
              x="241"
              y={obstacleNodeCenterY - 21}
              width="3.5"
              height="42"
              rx="1.75"
              fill="var(--color-warning)"
            />
            <text
              x="253"
              y={obstacleNodeCenterY - 4}
              fill="var(--color-text-primary)"
              fontSize="13"
              fontWeight="700"
            >
              {summary.obstacleSlotCount} Imprévus
            </text>
            <text x="253" y={obstacleNodeCenterY + 13} fill="var(--color-text-muted)" fontSize="11">
              Aléas du quotidien
            </text>

            {/* Col 2 -> Col 3 interactive ribbons starting cleanly at x=354 */}
            {OUTCOME_VISUALS.map((meta, idx) => {
              const bucket = summary.outcomes[meta.id];
              const yTop = 36 + idx * 46;
              const midY = yTop + 18;
              const isSelected = selectedOutcome === meta.id;
              const isDimmed = selectedOutcome !== null && !isSelected;
              const hasAny = bucket.count > 0;
              const srcY = meta.id === 'maintained' ? normalNodeCenterY : obstacleNodeCenterY;
              const strokeWidth = hasAny ? Math.max(3, Math.round((bucket.count / total) * 34)) : 2;

              return (
                <g
                  key={meta.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`Filtrer le ruban ${meta.shortLabel} : ${bucket.count} séances`}
                  data-myrte-screen="Onglet 4 : Bilan"
                  data-myrte-type="sankey-ribbon"
                  data-myrte-label={`Ruban ${meta.shortLabel}`}
                  className="proto-sankey-node"
                  style={{ opacity: isDimmed ? 0.34 : 1 }}
                  onClick={() => toggleOutcome(meta.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleOutcome(meta.id);
                    }
                  }}
                >
                  <path
                    d={`M 354 ${srcY} C 414 ${srcY}, 430 ${midY}, 486 ${midY}`}
                    stroke={meta.colorVar}
                    strokeWidth={strokeWidth}
                    strokeOpacity={isSelected ? 0.72 : hasAny ? 0.3 : 0.12}
                    fill="none"
                  />
                  <rect
                    x="486"
                    y={yTop}
                    width="224"
                    height="36"
                    rx="9"
                    fill={isSelected ? 'var(--color-brand-soft)' : 'var(--color-bg-surface)'}
                    stroke={isSelected ? meta.colorVar : 'var(--color-border-strong)'}
                    strokeWidth={isSelected ? 1.75 : 1}
                  />
                  <circle cx="503" cy={yTop + 18} r="4.5" fill={meta.colorVar} />
                  <text
                    x="516"
                    y={yTop + 22}
                    fill="var(--color-text-primary)"
                    fontSize="11.5"
                    fontWeight="600"
                  >
                    {meta.shortLabel}
                  </text>
                  <text
                    x="696"
                    y={yTop + 22}
                    textAnchor="end"
                    fill={meta.colorVar}
                    fontSize="12.5"
                    fontWeight="700"
                    className="myrte-tabular"
                  >
                    {bucket.count}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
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
