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

export function SankeyChart({
  summary,
  viewportMode,
  selectedOutcome,
  onSelectOutcome,
}: SankeyChartProps): JSX.Element {
  const total = Math.max(1, summary.initialPlannedCount + summary.bonusCount);
  const normalYEnd = 30 + Math.max(36, Math.round((summary.normalSlotCount / total) * 180));
  const obstacleYStart = normalYEnd + 16;
  const obstacleHeight = Math.max(36, 232 - obstacleYStart);

  const toggleOutcome = (id: SankeyOutcomeId): void => {
    onSelectOutcome(selectedOutcome === id ? null : id);
  };

  return (
    <div className="proto-stack">
      {/* Synthèse explicable (Niveau 1) */}
      <p className="proto-sankey-lead">{summary.summarySentence}</p>

      {/* Vue Mobile compacte OU filtre interactif partagé */}
      {viewportMode === 'mobile' ? (
        <div
          className="proto-sankey-mobile"
          data-myrte-screen="Onglet 4 : Bilan"
          data-myrte-type="chart"
          data-myrte-label="Sankey mobile compact"
        >
          <div className="proto-sankey-mobile__row">
            <strong>1. Origine :</strong>
            <span className="myrte-tabular">
              {summary.initialPlannedCount} prévues · +{summary.bonusCount} bonus
            </span>
          </div>
          <div className="proto-sankey-mobile__row">
            <strong>2. Contexte :</strong>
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
            viewBox="0 0 700 264"
            className="proto-sankey-svg"
            role="img"
            aria-label="Diagramme de Sankey interactif : Origine vers Contexte vers État final des séances"
          >
            <text x="68" y="16" textAnchor="middle" fill="var(--color-text-muted)" fontSize="11">
              1. Origine ({total})
            </text>
            <text x="310" y="16" textAnchor="middle" fill="var(--color-text-muted)" fontSize="11">
              2. Conditions rencontrées
            </text>
            <text x="595" y="16" textAnchor="middle" fill="var(--color-text-muted)" fontSize="11">
              3. Issue finale (cliquer pour filtrer)
            </text>

            {/* Col 1 -> Col 2 paths */}
            <path
              d={`M 134 95 C 185 95, 200 ${30 + (normalYEnd - 30) / 2}, 250 ${30 + (normalYEnd - 30) / 2}`}
              stroke="var(--color-success)"
              strokeWidth={Math.max(6, Math.round((summary.normalSlotCount / total) * 56))}
              strokeOpacity="0.28"
              fill="none"
            />
            <path
              d={`M 134 155 C 185 155, 200 ${obstacleYStart + obstacleHeight / 2}, 250 ${obstacleYStart + obstacleHeight / 2}`}
              stroke="var(--color-warning)"
              strokeWidth={Math.max(6, Math.round((summary.obstacleSlotCount / total) * 56))}
              strokeOpacity="0.34"
              fill="none"
            />

            {/* Col 1 nodes */}
            <rect x="12" y="34" width="122" height="148" rx="8" fill="var(--color-brand)" />
            <text x="73" y="98" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="700">
              {summary.initialPlannedCount} prévues
            </text>
            <text x="73" y="118" textAnchor="middle" fill="#ffffff" fontSize="11" opacity="0.9">
              Contrat S1–S4
            </text>

            <rect
              x="12"
              y="192"
              width="122"
              height="44"
              rx="8"
              fill="var(--color-info-soft)"
              stroke="var(--color-info)"
            />
            <text
              x="73"
              y="218"
              textAnchor="middle"
              fill="var(--color-info)"
              fontSize="12"
              fontWeight="700"
            >
              +{summary.bonusCount} Bonus
            </text>

            {/* Col 2 nodes */}
            <rect
              x="250"
              y="30"
              width="120"
              height={normalYEnd - 30}
              rx="8"
              fill="var(--color-success)"
            />
            <text
              x="310"
              y={30 + (normalYEnd - 30) / 2 - 4}
              textAnchor="middle"
              fill="#ffffff"
              fontSize="13"
              fontWeight="700"
            >
              {summary.normalSlotCount} Normal
            </text>
            <text
              x="310"
              y={30 + (normalYEnd - 30) / 2 + 13}
              textAnchor="middle"
              fill="#ffffff"
              fontSize="10"
            >
              Sans obstacle
            </text>

            <rect
              x="250"
              y={obstacleYStart}
              width="120"
              height={obstacleHeight}
              rx="8"
              fill="var(--color-warning)"
            />
            <text
              x="310"
              y={obstacleYStart + obstacleHeight / 2 - 4}
              textAnchor="middle"
              fill="#ffffff"
              fontSize="13"
              fontWeight="700"
            >
              {summary.obstacleSlotCount} Imprévus
            </text>
            <text
              x="310"
              y={obstacleYStart + obstacleHeight / 2 + 13}
              textAnchor="middle"
              fill="#ffffff"
              fontSize="10"
            >
              Aléas documentés
            </text>

            {/* Col 2 -> Col 3 interactive ribbons + outcome nodes */}
            {OUTCOME_VISUALS.map((meta, idx) => {
              const bucket = summary.outcomes[meta.id];
              const yTop = 28 + idx * 45;
              const midY = yTop + 17;
              const isSelected = selectedOutcome === meta.id;
              const hasAny = bucket.count > 0;
              const srcY =
                meta.id === 'maintained'
                  ? 30 + (normalYEnd - 30) / 2
                  : obstacleYStart + obstacleHeight / 2;
              const strokeWidth = hasAny ? Math.max(4, Math.round((bucket.count / total) * 44)) : 2;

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
                    d={`M 370 ${srcY} C 430 ${srcY}, 445 ${midY}, 500 ${midY}`}
                    stroke={meta.colorVar}
                    strokeWidth={strokeWidth}
                    strokeOpacity={isSelected ? 0.72 : hasAny ? 0.34 : 0.12}
                    fill="none"
                  />
                  <rect
                    x="500"
                    y={yTop}
                    width="188"
                    height="36"
                    rx="7"
                    fill={isSelected ? meta.colorVar : 'var(--color-bg-surface)'}
                    stroke={meta.colorVar}
                    strokeWidth={isSelected ? 2 : 1.5}
                  />
                  <text
                    x="512"
                    y={yTop + 22}
                    fill={isSelected ? '#ffffff' : 'var(--color-text-primary)'}
                    fontSize="11.5"
                    fontWeight="600"
                  >
                    {meta.shortLabel}
                  </text>
                  <text
                    x="676"
                    y={yTop + 22}
                    textAnchor="end"
                    fill={isSelected ? '#ffffff' : meta.colorVar}
                    fontSize="12"
                    fontWeight="700"
                  >
                    {bucket.count}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* Liste des séances filtrées lorsqu'un ruban est sélectionné */}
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
