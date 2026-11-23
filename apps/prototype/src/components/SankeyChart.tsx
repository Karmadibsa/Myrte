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
    shortLabel: 'Maintenues (Fait / Fait+)',
    colorVar: 'var(--color-success)',
    badgeTone: 'success',
  },
  {
    id: 'plan_b_rescheduled',
    shortLabel: 'Sauvées · Plan B / Décalées',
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

export function SankeyChart({
  summary,
  viewportMode,
  selectedOutcome,
  onSelectOutcome,
}: SankeyChartProps): JSX.Element {
  const total = Math.max(1, summary.initialPlannedCount + summary.bonusCount);
  const normalHeight = Math.max(36, Math.round((summary.normalSlotCount / total) * 148));
  const obstacleYStart = 38 + normalHeight + 24;
  const obstacleHeight = Math.max(36, 232 - obstacleYStart);

  const toggleOutcome = (id: SankeyOutcomeId): void => {
    onSelectOutcome(selectedOutcome === id ? null : id);
  };

  return (
    <div className="proto-stack">
      <p className="proto-sankey-lead">{summary.summarySentence}</p>

      {viewportMode === 'mobile' ? (
        <div
          className="proto-sankey-mobile"
          data-myrte-screen="Onglet 4 : Bilan"
          data-myrte-type="chart"
          data-myrte-label="Sankey mobile compact"
        >
          <div className="proto-sankey-mobile__row">
            <strong>1. Origine</strong>
            <span className="myrte-tabular">
              {summary.initialPlannedCount} prévues · +{summary.bonusCount} bonus
            </span>
          </div>
          <div className="proto-sankey-mobile__row">
            <strong>2. Contexte</strong>
            <span className="myrte-tabular">
              {summary.normalSlotCount} normal · {summary.obstacleSlotCount} imprévus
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
            viewBox="0 0 720 264"
            className="proto-sankey-svg"
            role="img"
            aria-label="Diagramme de Sankey interactif : Origine vers Contexte vers État final des séances"
          >
            <text
              x="128"
              y="18"
              textAnchor="middle"
              fill="var(--color-text-muted)"
              fontSize="11"
              fontWeight="600"
            >
              1. Origine ({total})
            </text>
            <text
              x="318"
              y="18"
              textAnchor="middle"
              fill="var(--color-text-muted)"
              fontSize="11"
              fontWeight="600"
            >
              2. Conditions
            </text>
            <text
              x="590"
              y="18"
              textAnchor="middle"
              fill="var(--color-text-muted)"
              fontSize="11"
              fontWeight="600"
            >
              3. Issue finale (cliquer pour filtrer)
            </text>

            {/* Col 1 -> Col 2 ribbons */}
            <path
              d={`M 134 95 C 205 95, 225 ${38 + normalHeight / 2}, 298 ${38 + normalHeight / 2}`}
              stroke="var(--color-success)"
              strokeWidth={Math.max(6, Math.round((summary.normalSlotCount / total) * 52))}
              strokeOpacity="0.22"
              fill="none"
            />
            <path
              d={`M 134 152 C 205 152, 225 ${obstacleYStart + obstacleHeight / 2}, 298 ${obstacleYStart + obstacleHeight / 2}`}
              stroke="var(--color-warning)"
              strokeWidth={Math.max(6, Math.round((summary.obstacleSlotCount / total) * 52))}
              strokeOpacity="0.24"
              fill="none"
            />

            {/* Col 1 thin editorial bars */}
            <rect x="122" y="38" width="12" height="140" rx="5" fill="var(--color-brand)" />
            <text
              x="110"
              y="102"
              textAnchor="end"
              fill="var(--color-text-primary)"
              fontSize="14"
              fontWeight="700"
            >
              {summary.initialPlannedCount} prévues
            </text>
            <text x="110" y="120" textAnchor="end" fill="var(--color-text-muted)" fontSize="11">
              Contrat S1–S4
            </text>

            <rect x="122" y="192" width="12" height="38" rx="5" fill="var(--color-info)" />
            <text
              x="110"
              y="216"
              textAnchor="end"
              fill="var(--color-info)"
              fontSize="12.5"
              fontWeight="700"
            >
              +{summary.bonusCount} Bonus
            </text>

            {/* Col 2 thin bars */}
            <rect
              x="298"
              y="38"
              width="12"
              height={normalHeight}
              rx="5"
              fill="var(--color-success)"
            />
            <text
              x="318"
              y={38 + normalHeight / 2 - 4}
              fill="var(--color-text-primary)"
              fontSize="13"
              fontWeight="700"
            >
              {summary.normalSlotCount} Normal
            </text>
            <text
              x="318"
              y={38 + normalHeight / 2 + 12}
              fill="var(--color-text-muted)"
              fontSize="10.5"
            >
              Sans obstacle
            </text>

            <rect
              x="298"
              y={obstacleYStart}
              width="12"
              height={obstacleHeight}
              rx="5"
              fill="var(--color-warning)"
            />
            <text
              x="318"
              y={obstacleYStart + obstacleHeight / 2 - 4}
              fill="var(--color-text-primary)"
              fontSize="13"
              fontWeight="700"
            >
              {summary.obstacleSlotCount} Imprévus
            </text>
            <text
              x="318"
              y={obstacleYStart + obstacleHeight / 2 + 12}
              fill="var(--color-text-muted)"
              fontSize="10.5"
            >
              Aléas tracés
            </text>

            {/* Col 2 -> Col 3 interactive ribbons + outcome rows */}
            {OUTCOME_VISUALS.map((meta, idx) => {
              const bucket = summary.outcomes[meta.id];
              const yTop = 32 + idx * 45;
              const midY = yTop + 18;
              const isSelected = selectedOutcome === meta.id;
              const hasAny = bucket.count > 0;
              const srcY =
                meta.id === 'maintained'
                  ? 38 + normalHeight / 2
                  : obstacleYStart + obstacleHeight / 2;
              const strokeWidth = hasAny ? Math.max(3, Math.round((bucket.count / total) * 38)) : 2;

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
                  onClick={() => toggleOutcome(meta.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleOutcome(meta.id);
                    }
                  }}
                >
                  <path
                    d={`M 392 ${srcY} C 438 ${srcY}, 452 ${midY}, 494 ${midY}`}
                    stroke={meta.colorVar}
                    strokeWidth={strokeWidth}
                    strokeOpacity={isSelected ? 0.65 : hasAny ? 0.28 : 0.1}
                    fill="none"
                  />
                  <rect
                    x="494"
                    y={yTop}
                    width="216"
                    height="36"
                    rx="8"
                    fill={isSelected ? 'var(--color-brand-soft)' : 'var(--color-bg-surface)'}
                    stroke={isSelected ? meta.colorVar : 'var(--color-border-strong)'}
                    strokeWidth={isSelected ? 1.8 : 1}
                  />
                  <circle cx="511" cy={yTop + 18} r="4.5" fill={meta.colorVar} />
                  <text
                    x="524"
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
            <p className="proto-card-text">Aucune séance dans cette catégorie sur la période.</p>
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
  );
}
