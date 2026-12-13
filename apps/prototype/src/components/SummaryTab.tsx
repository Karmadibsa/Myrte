import { useEffect, useState, type JSX } from 'react';
import {
  BarChartIcon,
  Button,
  Card,
  CheckCircleIcon,
  ChevronDownIcon,
  HeartHandshakeIcon,
  LockIcon,
  ShareIcon,
  TrendingUpIcon,
} from '@myrte/ui';
import {
  computeSankeyFlows,
  computeSocialContextRetention,
  computeWeeklySeries,
  type SankeyOutcomeId,
} from '../analytics/bilan-metrics';
import { SPORTS_CATALOG, type ActivePersonaId, type SportId } from '../data/cercle-axel-seed';
import {
  computeWeeklyKpis,
  getPersonaStudy,
  publishStoryCardToFeed,
  saveWeeklyReview,
  togglePrivateBodyMetrics,
  voteOnTrend,
  type PrototypeStoreState,
} from '../state/prototype-store';
import type { ViewportMode } from '../state/prototype-state';
import { ActivityRings, type ActivityRingInput } from './ActivityRings';
import { QuestionnairesDemo, type QuestionnaireMilestoneId } from './QuestionnairesDemo';
import { SankeyChart } from './SankeyChart';
import { SportIcon } from './SportIcon';
import { StoryCardGenerator } from './StoryCardGenerator';
import { EmptyState } from './ViewFeedback';
import { useTablistKeyDown } from '../utils/a11y-hooks';

export type SummarySubTab = 'overview' | 'trends' | 'study';

export interface SummaryTabProps {
  personaId: ActivePersonaId;
  viewportMode: ViewportMode;
  store: PrototypeStoreState;
  onUpdateStore: (next: PrototypeStoreState) => void;
  initialSubTab?: SummarySubTab;
  initialJalon?: QuestionnaireMilestoneId;
}

function TrendLineSvg({
  points,
  unit,
  strokeVar = 'var(--color-brand)',
  ariaLabel,
}: {
  points: readonly { label: string; value: number }[];
  unit: string;
  strokeVar?: string;
  ariaLabel: string;
}): JSX.Element {
  const width = 260;
  const height = 84;
  const padX = 28;
  const padY = 18;
  const values = points.map((p) => p.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = Math.max(1, maxVal - minVal);

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1 ? width / 2 : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const norm = (pt.value - minVal) / span;
    const y = height - padY - norm * (height - padY * 2);
    return { ...pt, x, y };
  });

  const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="proto-trend-svg proto-mt-2"
      role="img"
      aria-label={ariaLabel}
    >
      <line
        x1={padX}
        y1={height - padY}
        x2={width - padX}
        y2={height - padY}
        stroke="var(--color-border-subtle)"
        strokeWidth="1"
      />
      {coords.length > 1 ? (
        <polyline
          fill="none"
          stroke={strokeVar}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyline}
        />
      ) : null}
      {coords.map((c, idx) => (
        <g key={`${c.label}-${idx}`}>
          <circle cx={c.x} cy={c.y} r="4.5" fill={strokeVar} />
          <text
            x={c.x}
            y={Math.max(11, c.y - 8)}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fill="var(--color-text-primary)"
          >
            {c.value}
            {unit.startsWith('/') ? '' : ` ${unit}`}
          </text>
          <text
            x={c.x}
            y={height - 3}
            textAnchor="middle"
            fontSize="9.5"
            fill="var(--color-text-muted)"
          >
            {c.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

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
  initialSubTab = 'overview',
  initialJalon = 'j14',
}: SummaryTabProps): JSX.Element {
  const [subTab, setSubTab] = useState<SummarySubTab>(initialSubTab);
  const [selectedOutcome, setSelectedOutcome] = useState<SankeyOutcomeId | null>(null);
  const [sportFilter, setSportFilter] = useState<'all' | SportId>('all');
  const [storyOpen, setStoryOpen] = useState(false);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const handleSummaryTabKeyDown = useTablistKeyDown<SummarySubTab>(
    ['overview', 'trends', 'study'],
    subTab,
    setSubTab,
  );

  const existingReview = store.weeklyReviews[personaId]?.[0];
  const [reviewHelped, setReviewHelped] = useState(existingReview?.whatHelped ?? '');
  const [reviewComplicated, setReviewComplicated] = useState(existingReview?.whatComplicated ?? '');
  const [reviewWantsChange, setReviewWantsChange] = useState<'yes' | 'no' | 'unsure'>(
    existingReview?.wantsChange ?? 'no',
  );
  const [reviewSavedNotice, setReviewSavedNotice] = useState(false);

  const profile = store.profileOverrides[personaId];
  const personaStudy = getPersonaStudy(store, personaId);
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
  const scopedPlannedMinutes = scopedSessions.reduce((sum, s) => sum + s.plannedMinutes, 0);
  const continuityPct =
    scopedSessions.length > 0 ? Math.round((doneSessions.length / scopedSessions.length) * 100) : 0;

  const trackedEvolutionGoals = personaGoals.filter(
    (g) => g.category === 'sport_cap' || g.category === 'wellbeing',
  );
  const obstructedSessions = personaSessions.filter((s) => s.obstacle !== 'none');
  const salvagedObstructed = obstructedSessions.filter(
    (s) => s.status === 'completed_adapted' || s.usedPlanB,
  );
  const obstacleSalvagePct =
    obstructedSessions.length > 0
      ? Math.round((salvagedObstructed.length / obstructedSessions.length) * 100)
      : 0;

  const soloRet = socialRetention.find((r) => r.context === 'solo')?.retentionPct ?? 0;
  const duoRet = socialRetention.find((r) => r.context === 'duo')?.retentionPct ?? 0;
  const groupRet = socialRetention.find((r) => r.context === 'group')?.retentionPct ?? 0;

  const descriptiveTrends = [
    {
      id: 'trend-social',
      statement: `Vos séances en groupe / duo tiennent à ${groupRet} % / ${duoRet} % contre ${soloRet} % en solo.`,
      proof: `${personaSessions.filter((s) => s.socialContext !== 'solo').length} séance(s) partagée(s) sur S1–S4.`,
    },
    {
      id: 'trend-planb',
      statement:
        obstructedSessions.length > 0
          ? `Face aux imprévus, ${obstacleSalvagePct} % de vos créneaux ont été préservés par adaptation ou Plan B.`
          : 'Aucun imprévu majeur documenté sur vos 4 dernières semaines.',
      proof: `${salvagedObstructed.length} séance(s) préservée(s) sur ${obstructedSessions.length} imprévu(s) relevé(s).`,
    },
  ];

  const overallAdaptWording =
    overallKpi.counterfactualCount > 0
      ? `${overallKpi.counterfactualSavedMinutes} min maintenues grâce au Plan B`
      : `${overallKpi.adaptedKm} km réalisés en format adapté`;
  const scopedAdaptShort =
    scopedKpi.counterfactualCount > 0
      ? `${scopedKpi.counterfactualSavedMinutes} min Plan B`
      : `${scopedKpi.adaptedKm} km`;

  const summaryRings: ActivityRingInput[] = [
    {
      id: 'bilan-rhythm',
      label: 'Rythme actif',
      progressPct: scopedKpi.regularityActivePct ?? 0,
      valueText:
        scopedKpi.regularityActivePct === null
          ? weekMode === 'pause'
            ? 'Pause'
            : '—'
          : `${scopedKpi.regularityActivePct} %`,
      metaText:
        scopedSessions.length > 0
          ? `Cible initiale ${scopedKpi.regularityInitialPct ?? 0} %`
          : 'Aucune séance',
      tone: 'brand',
    },
    {
      id: 'bilan-volume',
      label: 'Volume réalisé',
      progressPct:
        scopedPlannedMinutes > 0 ? Math.round((filteredMinutes / scopedPlannedMinutes) * 100) : 0,
      valueText: formatDurationCompact(filteredMinutes),
      metaText: `${filteredKm.toString().replace('.', ',')} km · ${doneSessions.length} séances`,
      tone: 'success',
    },
    ...(scopedSessions.length > 0
      ? [
          {
            id: 'bilan-continuity',
            label: 'Continuité & Plan B',
            progressPct: continuityPct,
            valueText: formatDurationCompact(scopedKpi.adaptedMinutes),
            metaText: `${scopedKpi.adaptRatePct} % adapté · ${scopedAdaptShort}`,
            tone: 'info' as const,
          },
        ]
      : []),
  ];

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
            id={`summary-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={subTab === id}
            aria-controls={`summary-panel-${id}`}
            tabIndex={subTab === id ? 0 : -1}
            className={`proto-segment__btn ${subTab === id ? 'proto-segment__btn--active' : ''}`.trim()}
            data-myrte-screen="Onglet 4 : Bilan"
            data-myrte-type="tab"
            data-myrte-label={label}
            onKeyDown={handleSummaryTabKeyDown}
            onClick={() => setSubTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        key={subTab}
        id={`summary-panel-${subTab}`}
        role="tabpanel"
        aria-labelledby={`summary-tab-${subTab}`}
        className="proto-view-pane"
      >
        {subTab === 'overview' ? (
          <div className="proto-stack">
            <div className="proto-chip-row" role="group" aria-label="Filtrer le bilan par sport">
              <button
                type="button"
                className={`proto-chip ${sportFilter === 'all' ? 'proto-chip--active' : ''}`.trim()}
                onClick={() => {
                  setSportFilter('all');
                  setSelectedOutcome(null);
                }}
              >
                <span>Tous</span>
              </button>
              {SPORTS_CATALOG.map((sport) => (
                <button
                  key={sport.id}
                  type="button"
                  className={`proto-chip ${sportFilter === sport.id ? 'proto-chip--active' : ''}`.trim()}
                  onClick={() => {
                    setSportFilter(sport.id);
                    setSelectedOutcome(null);
                  }}
                >
                  <SportIcon sportId={sport.id} size={13} />
                  <span>{sport.label.split('/')[0]?.trim()}</span>
                </button>
              ))}
            </div>

            <Card
              padding="lg"
              variant="default"
              className="proto-rings-panel"
              data-myrte-screen="Onglet 4 : Bilan"
              data-myrte-type="chart"
              data-myrte-label="Synthèse anneaux S1–S4"
            >
              <ActivityRings size="md" items={summaryRings} title="Synthèse S1–S4" />
            </Card>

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
                  <EmptyState
                    title="Aucune séance sur ce filtre"
                    description="Aucune séance n’a été enregistrée pour ce sport sur les 4 dernières semaines."
                    actionLabel="Voir tous les sports"
                    onAction={() => {
                      setSportFilter('all');
                      setSelectedOutcome(null);
                    }}
                  />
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

            <details className="proto-native-details">
              <summary className="proto-native-details__summary">
                <span>Comprendre la lecture non punitive (A_initial, A_actif, Plan B)</span>
                <ChevronDownIcon size={16} className="proto-native-details__chevron" />
              </summary>
              <div className="proto-native-details__content">
                <ul className="proto-checklist">
                  <li>
                    <strong>A_initial :</strong> part des séances du contrat de départ maintenues ou
                    adaptées sur les semaines S1 à S4.
                  </li>
                  <li>
                    <strong>A_actif :</strong> neutralise vos repos assumés du dénominateur pour ne
                    jamais pénaliser une récupération choisie.
                  </li>
                  <li>
                    <strong>Plan B &amp; ajustements :</strong> chaque séance adaptée compte comme
                    continuité préservée plutôt que rupture.
                  </li>
                </ul>
              </div>
            </details>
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

                {(() => {
                  const maxUnits = Math.max(
                    routineCount,
                    ...weeklySeries.map((pt) => pt.done + pt.planB + pt.adapted + pt.bonus),
                    4,
                  );
                  const segH = Math.min(22, Math.floor(110 / maxUnits));
                  const targetY = 130 - routineCount * segH;
                  return (
                    <svg
                      viewBox="0 0 340 160"
                      className="proto-mini-sankey proto-mt-2"
                      role="img"
                      aria-label="Barres hebdomadaires empilées S1 à S4"
                    >
                      <line
                        x1="30"
                        y1={targetY}
                        x2="320"
                        y2={targetY}
                        stroke="var(--color-brand)"
                        strokeDasharray="4 4"
                        strokeWidth="1.5"
                      />
                      {weeklySeries.map((pt, idx) => {
                        const x = 48 + idx * 72;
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
                  );
                })()}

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
                  <h2 className="proto-card-title">Courbes d’évolution (J0 → J14 → J28)</h2>
                </div>
                {bodyTrack.weightKg.length > 0 || bodyTrack.waistCm.length > 0 ? (
                  <Button
                    variant={bodyTrack.showPrivateMetrics ? 'primary' : 'secondary'}
                    size="sm"
                    icon={<LockIcon size={14} />}
                    aria-expanded={bodyTrack.showPrivateMetrics}
                    onClick={() => onUpdateStore(togglePrivateBodyMetrics(store, personaId))}
                  >
                    Corporel privé
                  </Button>
                ) : null}
              </div>

              <div className="proto-grid proto-grid--2 proto-mt-3">
                {trackedEvolutionGoals.map((goal) => (
                  <div key={goal.id} className="proto-team-box">
                    <strong>{goal.title}</strong>
                    <TrendLineSvg
                      points={goal.historyPoints}
                      unit={goal.unit}
                      strokeVar={
                        goal.category === 'wellbeing' ? 'var(--color-info)' : 'var(--color-brand)'
                      }
                      ariaLabel={`Évolution ${goal.title}`}
                    />
                  </div>
                ))}
              </div>

              <div
                className={`proto-collapse ${bodyTrack.showPrivateMetrics && (bodyTrack.weightKg.length > 0 || bodyTrack.waistCm.length > 0) ? 'proto-collapse--open' : ''}`.trim()}
                aria-hidden={!bodyTrack.showPrivateMetrics}
              >
                <div className="proto-collapse__inner">
                  {bodyTrack.weightKg.length > 0 || bodyTrack.waistCm.length > 0 ? (
                    <div className="proto-drawer proto-mt-3 proto-stack-sm">
                      <div className="proto-inline-label">
                        <LockIcon size={14} />
                        <strong>Suivi personnel privé (non partagé)</strong>
                      </div>
                      <div className="proto-grid proto-grid--2">
                        {bodyTrack.weightKg.length > 0 ? (
                          <TrendLineSvg
                            points={bodyTrack.weightKg}
                            unit="kg"
                            strokeVar="var(--color-success)"
                            ariaLabel="Courbe privée du poids en kg"
                          />
                        ) : null}
                        {bodyTrack.waistCm.length > 0 ? (
                          <TrendLineSvg
                            points={bodyTrack.waistCm}
                            unit="cm"
                            strokeVar="var(--color-info)"
                            ariaLabel="Courbe privée du tour de taille en cm"
                          />
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </Card>

            {/* Explainable Trends + Weekly Qualitative Review */}
            <div className="proto-grid proto-grid--2">
              <Card padding="md">
                <h2 className="proto-card-title">Tendances observées</h2>
                <div className="proto-stack-sm proto-mt-2">
                  {descriptiveTrends.map((tr) => {
                    const currentVote = store.trendVotes[tr.id];
                    return (
                      <div key={tr.id} className="proto-team-box proto-stack-sm">
                        <p className="proto-card-text">{tr.statement}</p>
                        <div className="proto-inline-between">
                          <div className="proto-chip-row">
                            {(
                              [
                                ['relevant', 'Pertinent'],
                                ['not_relevant', 'Pas pertinent'],
                                ['unsure', '?'],
                              ] as const
                            ).map(([vId, vLabel]) => (
                              <button
                                key={vId}
                                type="button"
                                className={`proto-chip proto-chip--compact ${currentVote === vId ? 'proto-chip--active' : ''}`.trim()}
                                onClick={() => onUpdateStore(voteOnTrend(store, tr.id, vId))}
                              >
                                {vLabel}
                              </button>
                            ))}
                          </div>
                        </div>
                        <details className="proto-native-details proto-native-details--compact">
                          <summary className="proto-native-details__summary">
                            <span>Voir les preuves chiffrées</span>
                            <ChevronDownIcon size={14} className="proto-native-details__chevron" />
                          </summary>
                          <div className="proto-native-details__content">
                            <p className="proto-history-meta">{tr.proof}</p>
                          </div>
                        </details>
                      </div>
                    );
                  })}
                </div>
              </Card>

              <Card padding="md">
                <div className="proto-inline-between">
                  <h2 className="proto-card-title">Mon bilan de la semaine S4</h2>
                  {profile.weeklyReviewMoment ? (
                    <span className="proto-history-meta">{profile.weeklyReviewMoment}</span>
                  ) : null}
                </div>
                <div className="proto-stack-sm proto-mt-2">
                  <label className="proto-field">
                    <span className="proto-field__label">Qu’est-ce qui a aidé ?</span>
                    <textarea
                      rows={2}
                      className="proto-textarea"
                      placeholder="Ex. Préparer mon Plan B en amont, courir à deux…"
                      value={reviewHelped}
                      onChange={(e) => {
                        setReviewSavedNotice(false);
                        setReviewHelped(e.target.value);
                      }}
                    />
                  </label>
                  <label className="proto-field">
                    <span className="proto-field__label">Qu’est-ce qui a compliqué ?</span>
                    <input
                      type="text"
                      className="proto-input"
                      placeholder="Ex. Horaires tardifs, météo…"
                      value={reviewComplicated}
                      onChange={(e) => {
                        setReviewSavedNotice(false);
                        setReviewComplicated(e.target.value);
                      }}
                    />
                  </label>
                  <div className="proto-field">
                    <span className="proto-field__label">
                      Souhaitez-vous ajuster votre Semaine-Type ?
                    </span>
                    <div className="proto-chip-row">
                      {(
                        [
                          ['no', 'Non, garder'],
                          ['yes', 'Oui, ajuster'],
                          ['unsure', 'Pas sûr'],
                        ] as const
                      ).map(([wId, wLabel]) => (
                        <button
                          key={wId}
                          type="button"
                          className={`proto-chip ${reviewWantsChange === wId ? 'proto-chip--active' : ''}`.trim()}
                          onClick={() => setReviewWantsChange(wId)}
                        >
                          {wLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="proto-inline-between">
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<CheckCircleIcon size={14} />}
                      onClick={() => {
                        onUpdateStore(
                          saveWeeklyReview(store, personaId, {
                            weekLabel: 'Semaine S4',
                            whatHelped: reviewHelped.trim(),
                            whatComplicated: reviewComplicated.trim(),
                            wantsChange: reviewWantsChange,
                          }),
                        );
                        setReviewSavedNotice(true);
                      }}
                    >
                      Enregistrer ce bilan
                    </Button>
                    {reviewSavedNotice ? (
                      <span className="proto-history-meta">Bilan enregistré</span>
                    ) : null}
                  </div>
                </div>
              </Card>
            </div>
          </div>
        ) : null}

        {subTab === 'study' ? (
          <QuestionnairesDemo
            personaGoals={personaGoals}
            studyOptIn={personaStudy.optIn}
            store={store}
            onUpdateStore={onUpdateStore}
            initialJalon={initialJalon}
          />
        ) : null}
      </div>
    </div>
  );
}
