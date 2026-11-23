import { useState, type JSX } from 'react';
import {
  BarChartIcon,
  Button,
  CalendarCheckIcon,
  Card,
  CheckCircleIcon,
  EyeIcon,
  HeartHandshakeIcon,
  LockIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  StatTile,
  StatusBadge,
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

export function SummaryTab({
  personaId,
  viewportMode,
  store,
  onUpdateStore,
}: SummaryTabProps): JSX.Element {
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

  const sankey = computeSankeyFlows(personaSessions);
  const overallKpi = computeWeeklyKpis(personaSessions, weekMode);
  const weeklySeries = computeWeeklySeries(personaSessions, routineCount);
  const socialRetention = computeSocialContextRetention(personaSessions);

  const doneSessions = personaSessions.filter(
    (s) =>
      s.status === 'completed_as_planned' ||
      s.status === 'completed_plus' ||
      s.status === 'completed_adapted',
  );
  const filteredSportSessions =
    sportFilter === 'all' ? doneSessions : doneSessions.filter((s) => s.sportId === sportFilter);
  const filteredMinutes = filteredSportSessions.reduce((sum, s) => sum + s.actualMinutes, 0);
  const filteredKm =
    Math.round(filteredSportSessions.reduce((sum, s) => sum + s.actualKm, 0) * 10) / 10;

  const capGoal = personaGoals.find((g) => g.category === 'sport_cap') ?? personaGoals[0];
  const wellbeingGoal = personaGoals.find((g) => g.category === 'wellbeing');

  const adaptWording =
    overallKpi.counterfactualCount > 0
      ? `${overallKpi.counterfactualSavedMinutes} min maintenus grâce à l’adaptation`
      : `${overallKpi.adaptedKm} km réalisés lors de séances adaptées`;

  return (
    <div className="proto-stack" data-myrte-screen="Onglet 4 : Bilan">
      <div className="proto-page-head">
        <div className="proto-inline-between">
          <StatusBadge tone="success" icon={<ShieldCheckIcon size={14} />}>
            Accès permanent · Jamais verrouillé par les questionnaires
          </StatusBadge>
          <Button variant="secondary" size="sm" onClick={() => setStoryOpen((prev) => !prev)}>
            {storyOpen ? 'Masquer Carte Bilan' : 'Carte Bilan du mois (.svg)'}
          </Button>
        </div>
        <h1 className="proto-page-title">Bilan &amp; Diagramme de Flux (Sankey)</h1>
        <p className="proto-page-subtitle">
          Observer ce qui était prévu, ce qui a changé face aux imprévus et ce que vous avez
          maintenu sur S1–S4.
        </p>
      </div>

      {storyOpen ? (
        <StoryCardGenerator
          title="Bilan du mois · S1 à S4"
          subtitle={`Régularité active ${overallKpi.regularityActivePct ?? 0} % · ${overallKpi.completedCount} séances bouclées`}
          badgeText="Carte Bilan Mensuel"
          metricsLine={`${overallKpi.totalMinutes} min · ${overallKpi.totalKm} km · ${overallKpi.adaptedCount} adaptées`}
          highlightNote={adaptWording}
          onClose={() => setStoryOpen(false)}
          onShareToCircle={() =>
            onUpdateStore(
              publishStoryCardToFeed(store, personaId, {
                title: 'Bilan du mois · S1 à S4',
                summary: `Régularité active ${overallKpi.regularityActivePct ?? 0} % · ${overallKpi.totalMinutes} min · ${overallKpi.totalKm} km · ${adaptWording}`,
                badge: 'Carte Bilan Mensuel',
              }),
            )
          }
        />
      ) : null}

      {/* 1. Les 4 Cartes KPI (§7.1) */}
      <div className="proto-grid proto-grid--2">
        <StatTile
          label="Régularité active (A_actif)"
          value={
            overallKpi.regularityActivePct === null
              ? 'Pause'
              : `${overallKpi.regularityActivePct} %`
          }
          meta={`Contrat initial : ${overallKpi.regularityInitialPct ?? 0} %`}
          tone="success"
          icon={<CheckCircleIcon size={16} />}
          data-myrte-screen="Onglet 4 : Bilan"
          data-myrte-type="card"
          data-myrte-label="KPI Régularité A_actif"
        />
        <StatTile
          label={`Adaptation · D_adapt ${overallKpi.adaptRatePct} %`}
          value={`${overallKpi.adaptedMinutes} min`}
          meta={adaptWording}
          tone="warning"
          icon={<RefreshCwIcon size={16} />}
          data-myrte-screen="Onglet 4 : Bilan"
          data-myrte-type="card"
          data-myrte-label="KPI Volume adapté M_adapt"
        />
        <StatTile
          label="Volume cumulé (filtré)"
          value={`${filteredMinutes} min`}
          meta={`${filteredKm} km · ${filteredSportSessions.length} séances`}
          tone="brand"
          icon={<CalendarCheckIcon size={16} />}
        />
        <StatTile
          label="Interactions sociales H2"
          value={`${store.socialInteractionsCount}`}
          meta="Boosts SOS, réactions & sorties"
          tone="info"
          icon={<HeartHandshakeIcon size={16} />}
        />
      </div>

      {/* Filtre par sport */}
      <div className="proto-chip-row" role="group" aria-label="Filtrer le volume par sport">
        {(
          [
            ['all', 'Tous sports'],
            ['running', 'Course'],
            ['trail', 'Trail'],
            ['strength', 'Renforcement'],
            ['walking', 'Marche'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`proto-chip ${sportFilter === id ? 'proto-chip--active' : ''}`.trim()}
            onClick={() => setSportFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 2. Diagramme Sankey interactif SVG (§13.1) */}
      <Card
        padding="lg"
        variant="default"
        data-myrte-screen="Onglet 4 : Bilan"
        data-myrte-type="chart"
        data-myrte-label="Diagramme Sankey H1"
      >
        <div className="proto-inline-between">
          <div className="proto-inline-label">
            <BarChartIcon size={18} />
            <h2 className="proto-card-title">Flux H1 · Du Prévu au Réalisé face aux aléas</h2>
          </div>
          <StatusBadge tone="brand">
            {viewportMode === 'mobile' ? 'Vue Mobile compacte' : 'Vue Desktop 3 colonnes'}
          </StatusBadge>
        </div>

        <SankeyChart
          summary={sankey}
          viewportMode={viewportMode}
          selectedOutcome={selectedOutcome}
          onSelectOutcome={setSelectedOutcome}
        />
      </Card>

      {/* 3. Les 3 Graphiques complémentaires (§13.2) */}
      <div className="proto-grid proto-grid--2">
        {/* Barres empilées S1 -> S4 */}
        <Card
          padding="md"
          data-myrte-screen="Onglet 4 : Bilan"
          data-myrte-type="chart"
          data-myrte-label="Barres S1 à S4"
        >
          <h3 className="proto-card-title">Constance hebdomadaire (S1 → S4)</h3>
          <p className="proto-card-text">
            Cible routine : {routineCount} séances/sem. (maintenues + Plan B + adaptées + bonus).
          </p>
          <svg
            viewBox="0 0 340 160"
            className="proto-mini-sankey"
            role="img"
            aria-label="Barres hebdomadaires empilées S1 à S4"
          >
            {/* Ligne cible */}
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
        </Card>

        {/* Comparaison En groupe vs À deux vs En solo */}
        <Card
          padding="md"
          data-myrte-screen="Onglet 4 : Bilan"
          data-myrte-type="chart"
          data-myrte-label="Comparaison Solo Duo Groupe"
        >
          <h3 className="proto-card-title">Maintien par contexte social (§13.2)</h3>
          <p className="proto-card-text">
            Comparaison descriptive En groupe (Blablarun) vs À deux vs En solo.
          </p>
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
        </Card>
      </div>

      {/* Courbes J0 -> J14 -> J28 + Données corporelles privées optionnelles */}
      <Card
        padding="md"
        data-myrte-screen="Onglet 4 : Bilan"
        data-myrte-type="chart"
        data-myrte-label="Courbes J0 J14 J28"
      >
        <div className="proto-inline-between">
          <div className="proto-inline-label">
            <TrendingUpIcon size={18} />
            <h3 className="proto-card-title">Évolution multi-objectifs (J0 → J14 → J28)</h3>
          </div>
          {bodyTrack.weightKg.length > 0 ? (
            <Button
              variant="secondary"
              size="sm"
              icon={<EyeIcon size={14} />}
              onClick={() => onUpdateStore(togglePrivateBodyMetrics(store, personaId))}
            >
              {bodyTrack.showPrivateMetrics ? 'Masquer poids / cm' : 'Afficher courbe privée poids'}
            </Button>
          ) : null}
        </div>

        <div className="proto-grid proto-grid--2 proto-mt-3">
          {capGoal ? (
            <div className="proto-team-box">
              <strong>{capGoal.title}</strong>
              <div className="proto-card-text myrte-tabular proto-mt-2">
                {capGoal.historyPoints
                  .map((p) => `${p.label} : ${p.value} ${capGoal.unit}`)
                  .join(' → ')}
              </div>
            </div>
          ) : null}
          {wellbeingGoal ? (
            <div className="proto-team-box">
              <strong>{wellbeingGoal.title}</strong>
              <div className="proto-card-text myrte-tabular proto-mt-2">
                {wellbeingGoal.historyPoints.map((p) => `${p.label} : ${p.value}/10`).join(' → ')}
              </div>
            </div>
          ) : null}
        </div>

        {bodyTrack.showPrivateMetrics && bodyTrack.weightKg.length > 0 ? (
          <div className="proto-drawer proto-mt-3">
            <div className="proto-inline-label">
              <LockIcon size={14} />
              <strong>Courbe privée facultative (hors calcul d’IMC)</strong>
            </div>
            <div className="proto-card-text myrte-tabular">
              Poids : {bodyTrack.weightKg.map((p) => `${p.label} ${p.value} kg`).join(' → ')} · Tour
              de taille : {bodyTrack.waistCm.map((p) => `${p.label} ${p.value} cm`).join(' → ')}
            </div>
          </div>
        ) : null}
      </Card>

      {/* 4. Questionnaires dynamiques J14 / J28 / Volet E */}
      <QuestionnairesDemo personaGoals={personaGoals} studyOptIn={store.studyOptIn} />
    </div>
  );
}
