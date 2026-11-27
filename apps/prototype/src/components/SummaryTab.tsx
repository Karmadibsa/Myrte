import { useState, type JSX } from 'react';
import {
  BarChartIcon,
  Button,
  Card,
  DumbbellIcon,
  FootprintsIcon,
  HeartHandshakeIcon,
  LockIcon,
  MountainIcon,
  ShareIcon,
  StatTile,
  TrendingUpIcon,
} from '@myrte/ui';
import {
  computeSankeyFlows,
  computeSocialContextRetention,
  computeWeeklySeries,
  type SankeyOutcomeId,
} from '../analytics/bilan-metrics';
import type { ActivePersonaId, SportId } from '../data/cercle-axel-seed';
import {
  computeWeeklyKpis,
  publishStoryCardToFeed,
  togglePrivateBodyMetrics,
  type PrototypeStoreState,
} from '../state/prototype-store';
import type { ViewportMode } from '../state/prototype-state';
import { QuestionnairesDemo } from './QuestionnairesDemo';
import { SankeyChart } from './SankeyChart';
import { StoryCardGenerator } from './StoryCardGenerator';

export interface SummaryTabProps {
  personaId: ActivePersonaId;
  viewportMode: ViewportMode;
  store: PrototypeStoreState;
  onUpdateStore: (next: PrototypeStoreState) => void;
}

type SummarySubTab = 'overview' | 'trends' | 'study';

function formatDurationCompact(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${h}h` : `${h}h${String(rem).padStart(2, '0')}`;
}

export function SummaryTab({
  personaId,
  viewportMode,
  store,
  onUpdateStore,
}: SummaryTabProps): JSX.Element {
  const [subTab, setSubTab] = useState<SummarySubTab>('overview');
  const [selectedOutcome, setSelectedOutcome] = useState<SankeyOutcomeId | null>(null);
  const [sportFilter, setSportFilter] = useState<'all' | SportId>('all');
  const [storyOpen, setStoryOpen] = useState(false);

  const personaSessions = store.sessions.filter((s) => s.personaId === personaId);
  const personaGoals = store.goals.filter((g) => g.personaId === personaId);
  const routineCount = Math.max(
    1,
    store.routineSlots.filter((r) => r.personaId === personaId).length,
  );
  const weekMode = store.weekModes[personaId];
  const bodyTrack = store.bodyMetrics[personaId];

  const scopedSessions =
    sportFilter === 'all'
      ? personaSessions
      : personaSessions.filter((s) => s.sportId === sportFilter);

  const sankey = computeSankeyFlows(scopedSessions);
  const overallKpi = computeWeeklyKpis(personaSessions, weekMode);
  const scopedKpi = computeWeeklyKpis(scopedSessions, weekMode);
  const weeklySeries = computeWeeklySeries(personaSessions, routineCount);
  const socialRetention = computeSocialContextRetention(personaSessions);

  const doneSessions = scopedSessions.filter(
    (s) =>
      s.status === 'completed_as_planned' ||
      s.status === 'completed_plus' ||
      s.status === 'completed_adapted',
  );
  const filteredMinutes = doneSessions.reduce((sum, s) => sum + s.actualMinutes, 0);
  const filteredKm = Math.round(doneSessions.reduce((sum, s) => sum + s.actualKm, 0) * 10) / 10;

  const capGoal = personaGoals.find((g) => g.category === 'sport_cap') ?? personaGoals[0];
  const wellbeingGoal = personaGoals.find((g) => g.category === 'wellbeing');

  const overallAdaptWording =
    overallKpi.counterfactualCount > 0
      ? `${overallKpi.counterfactualSavedMinutes} min maintenues grâce au Plan B`
      : `${overallKpi.adaptedKm} km réalisés en format adapté`;
  const scopedAdaptShort =
    scopedKpi.counterfactualCount > 0
      ? `${scopedKpi.counterfactualSavedMinutes} min Plan B`
      : `${scopedKpi.adaptedKm} km`;

  return (
    <div className="proto-stack" data-myrte-screen="Onglet 4 : Bilan">
      <div className="proto-page-head">
        <div className="proto-inline-between">
          <h1 className="proto-page-title">Bilan</h1>
          <Button
            variant="secondary"
            size="sm"
            icon={<ShareIcon size={15} />}
            onClick={() => setStoryOpen((prev) => !prev)}
          >
            {storyOpen ? 'Fermer' : 'Partager'}
          </Button>
        </div>
      </div>

      <div
        className={`proto-collapse ${storyOpen ? 'proto-collapse--open' : ''}`.trim()}
        aria-hidden={!storyOpen}
      >
        <div className="proto-collapse__inner">
          {storyOpen ? (
            <StoryCardGenerator
              title="Bilan du mois · S1 à S4"
              subtitle={`Régularité ${overallKpi.regularityActivePct ?? 0} % · ${overallKpi.completedCount} séances bouclées`}
              badgeText="Carte Bilan Mensuel"
              kickerText="Bilan mensuel"
              {...(overallKpi.regularityActivePct !== null
                ? { progressPct: overallKpi.regularityActivePct }
                : {})}
              metricsLine={`${overallKpi.totalMinutes} min · ${overallKpi.totalKm} km · ${overallKpi.adaptedCount} adaptées`}
              highlightNote={overallAdaptWording}
              onClose={() => setStoryOpen(false)}
              onShareToCircle={() =>
                onUpdateStore(
                  publishStoryCardToFeed(store, personaId, {
                    title: 'Bilan du mois · S1 à S4',
                    summary: `Régularité ${overallKpi.regularityActivePct ?? 0} % · ${overallKpi.totalMinutes} min · ${overallKpi.totalKm} km · ${overallAdaptWording}`,
                    badge: 'Carte Bilan Mensuel',
                  }),
                )
              }
            />
          ) : null}
        </div>
      </div>

      <div className="proto-segment" role="tablist" aria-label="Sous-sections du Bilan">
        {(
          [
            ['overview', 'Synthèse'],
            ['trends', 'Évolution'],
            ['study', 'Suivi étude'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={subTab === id}
            className={`proto-segment__btn ${subTab === id ? 'proto-segment__btn--active' : ''}`.trim()}
            data-myrte-screen="Onglet 4 : Bilan"
            data-myrte-type="tab"
            data-myrte-label={label}
            onClick={() => setSubTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div key={subTab} className="proto-view-pane">
        {subTab === 'overview' ? (
          <div className="proto-stack">
            <div className="proto-chip-row" role="group" aria-label="Filtrer le bilan par sport">
              {(
                [
                  { id: 'all', label: 'Tous', icon: null },
                  { id: 'running', label: 'Course', icon: <FootprintsIcon size={13} /> },
                  { id: 'trail', label: 'Trail', icon: <MountainIcon size={13} /> },
                  { id: 'strength', label: 'Renforcement', icon: <DumbbellIcon size={13} /> },
                  { id: 'walking', label: 'Marche', icon: <FootprintsIcon size={13} /> },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`proto-chip ${sportFilter === item.id ? 'proto-chip--active' : ''}`.trim()}
                  onClick={() => {
                    setSportFilter(item.id);
                    setSelectedOutcome(null);
                  }}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            <div className="proto-grid proto-grid--3">
              <StatTile
                label="Régularité"
                value={
                  scopedKpi.regularityActivePct === null
                    ? weekMode === 'pause'
                      ? 'Pause'
                      : '—'
                    : `${scopedKpi.regularityActivePct} %`
                }
                meta={
                  scopedSessions.length > 0
                    ? `Cible ${scopedKpi.regularityInitialPct ?? 0} %`
                    : 'Aucune séance'
                }
                tone="brand"
                data-myrte-screen="Onglet 4 : Bilan"
                data-myrte-type="card"
                data-myrte-label="KPI Régularité A_actif"
              />
              <StatTile
                label="Temps adapté"
                value={formatDurationCompact(scopedKpi.adaptedMinutes)}
                meta={`${scopedKpi.adaptRatePct} % · ${scopedAdaptShort}`}
                tone="neutral"
                data-myrte-screen="Onglet 4 : Bilan"
                data-myrte-type="card"
                data-myrte-label="KPI Volume adapté M_adapt"
              />
              <StatTile
                label="Volume"
                value={formatDurationCompact(filteredMinutes)}
                meta={`${filteredKm.toString().replace('.', ',')} km · ${doneSessions.length} séances`}
                tone="neutral"
              />
            </div>

            <Card
              padding="lg"
              variant="default"
              data-myrte-screen="Onglet 4 : Bilan"
              data-myrte-type="chart"
              data-myrte-label="Diagramme Sankey H1"
            >
              <div className="proto-inline-label">
                <BarChartIcon size={18} />
                <h2 className="proto-card-title">Du prévu au réalisé</h2>
              </div>

              <div className="proto-mt-2">
                {scopedSessions.length === 0 ? (
                  <p className="proto-card-text">
                    Aucune séance enregistrée pour ce filtre sportif sur S1–S4.
                  </p>
                ) : (
                  <SankeyChart
                    summary={sankey}
                    viewportMode={viewportMode}
                    selectedOutcome={selectedOutcome}
                    onSelectOutcome={setSelectedOutcome}
                  />
                )}
              </div>
            </Card>
          </div>
        ) : null}

        {subTab === 'trends' ? (
          <div className="proto-stack">
            <div className="proto-grid proto-grid--2">
              <Card
                padding="md"
                data-myrte-screen="Onglet 4 : Bilan"
                data-myrte-type="chart"
                data-myrte-label="Barres S1 à S4"
              >
                <h2 className="proto-card-title">Constance (S1–S4)</h2>
                <p className="proto-eyebrow">Cible · {routineCount}/sem.</p>

                <svg
                  viewBox="0 0 340 160"
                  className="proto-mini-sankey proto-mt-2"
                  role="img"
                  aria-label="Barres hebdomadaires empilées S1 à S4"
                >
                  <line
                    x1="30"
                    y1={130 - routineCount * 22}
                    x2="320"
                    y2={130 - routineCount * 22}
                    stroke="var(--color-brand)"
                    strokeDasharray="4 4"
                    strokeWidth="1.5"
                  />
                  {weeklySeries.map((pt, idx) => {
                    const x = 48 + idx * 72;
                    const segH = 22;
                    const yDone = 130 - pt.done * segH;
                    const yPlanB = yDone - pt.planB * segH;
                    const yAdapt = yPlanB - pt.adapted * segH;
                    const yBonus = yAdapt - pt.bonus * segH;

                    return (
                      <g key={pt.weekLabel}>
                        {pt.done > 0 ? (
                          <rect
                            x={x}
                            y={yDone}
                            width="36"
                            height={pt.done * segH}
                            rx="3"
                            fill="var(--color-success)"
                          />
                        ) : null}
                        {pt.planB > 0 ? (
                          <rect
                            x={x}
                            y={yPlanB}
                            width="36"
                            height={pt.planB * segH}
                            rx="3"
                            fill="var(--color-info)"
                          />
                        ) : null}
                        {pt.adapted > 0 ? (
                          <rect
                            x={x}
                            y={yAdapt}
                            width="36"
                            height={pt.adapted * segH}
                            rx="3"
                            fill="var(--color-warning)"
                          />
                        ) : null}
                        {pt.bonus > 0 ? (
                          <rect
                            x={x}
                            y={yBonus}
                            width="36"
                            height={pt.bonus * segH}
                            rx="3"
                            fill="var(--color-brand)"
                          />
                        ) : null}
                        <text
                          x={x + 18}
                          y="150"
                          textAnchor="middle"
                          fill="var(--color-text-secondary)"
                          fontSize="11"
                          fontWeight="600"
                        >
                          {pt.weekLabel}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                <div className="proto-legend-row proto-mt-2" aria-label="Légende du graphique">
                  <span className="proto-legend-item">
                    <span
                      className="proto-legend-dot"
                      style={{ background: 'var(--color-success)' }}
                    />
                    <span>Fait</span>
                  </span>
                  <span className="proto-legend-item">
                    <span
                      className="proto-legend-dot"
                      style={{ background: 'var(--color-info)' }}
                    />
                    <span>Plan B</span>
                  </span>
                  <span className="proto-legend-item">
                    <span
                      className="proto-legend-dot"
                      style={{ background: 'var(--color-warning)' }}
                    />
                    <span>Adaptée</span>
                  </span>
                  <span className="proto-legend-item">
                    <span
                      className="proto-legend-dot"
                      style={{ background: 'var(--color-brand)' }}
                    />
                    <span>Bonus</span>
                  </span>
                </div>
              </Card>

              <Card
                padding="md"
                data-myrte-screen="Onglet 4 : Bilan"
                data-myrte-type="chart"
                data-myrte-label="Comparaison Solo Duo Groupe"
              >
                <h2 className="proto-card-title">Par contexte</h2>
                <div className="proto-stack proto-mt-3">
                  {socialRetention.map((row) => (
                    <div key={row.context}>
                      <div className="proto-inline-between proto-card-text myrte-tabular">
                        <span>{row.label}</span>
                        <strong>
                          {row.completed}/{row.total} ({row.retentionPct} %)
                        </strong>
                      </div>
                      <div className="proto-progress-track proto-mt-2">
                        <div
                          className="proto-progress-fill"
                          style={{
                            width: `${row.retentionPct}%`,
                            background:
                              row.context === 'group'
                                ? 'var(--color-success)'
                                : row.context === 'duo'
                                  ? 'var(--color-brand)'
                                  : 'var(--color-info)',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="proto-post-footer">
                  <span className="proto-inline-label proto-history-meta">
                    <HeartHandshakeIcon size={14} />
                    <span>Entraide Cercle</span>
                  </span>
                  <strong className="proto-card-text myrte-tabular">
                    {store.socialInteractionsCount} interactions
                  </strong>
                </div>
              </Card>
            </div>

            <Card
              padding="md"
              data-myrte-screen="Onglet 4 : Bilan"
              data-myrte-type="chart"
              data-myrte-label="Courbes J0 J14 J28"
            >
              <div className="proto-inline-between">
                <div className="proto-inline-label">
                  <TrendingUpIcon size={18} />
                  <h2 className="proto-card-title">Jalons (J0–J28)</h2>
                </div>
                {bodyTrack.weightKg.length > 0 ? (
                  <Button
                    variant={bodyTrack.showPrivateMetrics ? 'primary' : 'secondary'}
                    size="sm"
                    icon={<LockIcon size={14} />}
                    aria-expanded={bodyTrack.showPrivateMetrics}
                    onClick={() => onUpdateStore(togglePrivateBodyMetrics(store, personaId))}
                  >
                    Corporel
                  </Button>
                ) : null}
              </div>

              <div className="proto-grid proto-grid--2 proto-mt-3">
                {capGoal ? (
                  <div className="proto-team-box">
                    <strong>{capGoal.title}</strong>
                    <div className="proto-milestone-row proto-mt-2">
                      {capGoal.historyPoints.map((p, idx) => (
                        <span
                          key={p.label}
                          className={`proto-milestone-chip ${idx === capGoal.historyPoints.length - 1 ? 'proto-milestone-chip--current' : ''}`.trim()}
                        >
                          <span>{p.label}</span>
                          <strong>
                            {p.value}{' '}
                            {p.value === 1 && capGoal.unit.endsWith('s')
                              ? capGoal.unit.slice(0, -1)
                              : capGoal.unit}
                          </strong>
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {wellbeingGoal ? (
                  <div className="proto-team-box">
                    <strong>{wellbeingGoal.title}</strong>
                    <div className="proto-milestone-row proto-mt-2">
                      {wellbeingGoal.historyPoints.map((p, idx) => (
                        <span
                          key={p.label}
                          className={`proto-milestone-chip ${idx === wellbeingGoal.historyPoints.length - 1 ? 'proto-milestone-chip--current' : ''}`.trim()}
                        >
                          <span>{p.label}</span>
                          <strong>{p.value}/10</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              <div
                className={`proto-collapse ${bodyTrack.showPrivateMetrics && bodyTrack.weightKg.length > 0 ? 'proto-collapse--open' : ''}`.trim()}
                aria-hidden={!bodyTrack.showPrivateMetrics}
              >
                <div className="proto-collapse__inner">
                  {bodyTrack.weightKg.length > 0 ? (
                    <div className="proto-drawer proto-mt-3">
                      <div className="proto-inline-label">
                        <LockIcon size={14} />
                        <strong>Suivi personnel privé (non partagé)</strong>
                      </div>
                      <div className="proto-card-text myrte-tabular">
                        Poids :{' '}
                        {bodyTrack.weightKg.map((p) => `${p.label} ${p.value} kg`).join(' → ')} ·
                        Tour de taille :{' '}
                        {bodyTrack.waistCm.map((p) => `${p.label} ${p.value} cm`).join(' → ')}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </Card>
          </div>
        ) : null}

        {subTab === 'study' ? (
          <QuestionnairesDemo personaGoals={personaGoals} studyOptIn={store.studyOptIn} />
        ) : null}
      </div>
    </div>
  );
}
