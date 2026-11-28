import { useState, type JSX } from 'react';
import { BarChartIcon, Button, Card, DownloadIcon, StatTile, StatusBadge } from '@myrte/ui';
import {
  buildAnonymizedResearchExport,
  classifyH1Participant,
  computeSankeyFlows,
  evaluateH1CohortVerdict,
  type H1Classification,
  type SankeyOutcomeId,
} from '../analytics/bilan-metrics';
import { ADMIN_COHORT_SEED, ADMIN_H2_MECHANISMS_SEED } from '../data/admin-cohort-seed';
import type { PrototypeStoreState } from '../state/prototype-store';
import type { ViewportMode } from '../state/prototype-state';
import { SankeyChart } from './SankeyChart';

export interface AdminDashboardProps {
  viewportMode: ViewportMode;
  store: PrototypeStoreState;
}

const H1_BADGE_MAP: Record<
  H1Classification,
  { label: string; tone: 'success' | 'danger' | 'warning' | 'neutral' }
> = {
  favorable: { label: 'Cas favorable', tone: 'success' },
  defavorable: { label: 'Cas défavorable', tone: 'danger' },
  mixte: { label: 'Cas mixte', tone: 'warning' },
  non_evaluable: { label: 'Non évaluable', tone: 'neutral' },
};

function downloadResearchExport(json: string): void {
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'myrte-export-recherche-anonymise.json';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function AdminDashboard({ viewportMode, store }: AdminDashboardProps): JSX.Element {
  const [selectedOutcome, setSelectedOutcome] = useState<SankeyOutcomeId | null>(null);

  const verdict = evaluateH1CohortVerdict(ADMIN_COHORT_SEED);
  // Sankey agrégé hors compte créateur Axel (uniquement Prisca + Stéphane en démo + traces pilote)
  const pilotDemoSessions = store.sessions.filter((s) => s.personaId !== 'axel');
  const cohortSankey = computeSankeyFlows(pilotDemoSessions);

  const customTagsRollup = Array.from(
    new Set([...store.customTags, ...ADMIN_COHORT_SEED.flatMap((row) => row.customTags)]),
  );

  return (
    <div className="proto-stack" data-myrte-screen="Dashboard Chercheur (apps/admin)">
      <div className="proto-admin-notice" role="note">
        <strong>Maquette Chercheur dédiée (local uniquement)</strong>
        <span>
          Séparée de la maquette publique via <code>?admin=1</code> ou <code>#admin</code> · hors
          questionnaire d’avis testeur.
        </span>
      </div>

      <div className="proto-page-head">
        <div className="proto-inline-between">
          <h1 className="proto-page-title">Tableau de bord Chercheur (P01 à P10)</h1>
          <Button
            variant="primary"
            size="sm"
            icon={<DownloadIcon size={15} />}
            data-myrte-screen="Dashboard Chercheur (apps/admin)"
            data-myrte-type="button"
            data-myrte-label="Export JSON recherche anonymisé"
            onClick={() =>
              downloadResearchExport(
                buildAnonymizedResearchExport(
                  ADMIN_COHORT_SEED,
                  ADMIN_H2_MECHANISMS_SEED,
                  customTagsRollup,
                ),
              )
            }
          >
            Exporter JSON anonymisé
          </Button>
        </div>
        <p className="proto-page-subtitle">
          Cohorte P01 à P10, MFA AAL2, compte créateur exclu. Entonnoir J0 à J42+, contrat initial /
          actif et classement H1/H2.
        </p>
      </div>

      {/* KPI Entonnoir & Verdict H1 */}
      <div className="proto-grid proto-grid--2">
        <StatTile
          label="Entonnoir étude Bêta"
          value="8 / 10"
          meta="J0: 10 · J14: 9 · J28: 8 · J42+: 6 · Volet E: 2"
          tone="brand"
        />
        <StatTile
          label="Verdict H1 automatique"
          value={`${verdict.counts.favorable} / ${verdict.evaluableCount} favorables`}
          meta={`Seuil >= 5 évaluables (${verdict.evaluableCount}) · Mixtes: ${verdict.counts.mixte} · Défav.: ${verdict.counts.defavorable} · Non éval.: ${verdict.counts.non_evaluable}`}
          tone="success"
        />
      </div>

      {/* Tableau P01..P10 H1 */}
      <Card
        padding="md"
        data-myrte-screen="Dashboard Chercheur (apps/admin)"
        data-myrte-type="card"
        data-myrte-label="Tableau classification H1"
      >
        <h2 className="proto-card-title">Classement H1 pseudonymisé (4 catégories exclusives)</h2>
        <div className="proto-table-wrap proto-mt-2">
          <table className="proto-table myrte-tabular">
            <thead>
              <tr>
                <th>ID</th>
                <th>Jalon</th>
                <th>A_initial</th>
                <th>A_actif</th>
                <th>D_adapt / M_adapt</th>
                <th>C1 / C2a / D1</th>
                <th>Verdict H1</th>
              </tr>
            </thead>
            <tbody>
              {ADMIN_COHORT_SEED.map((row) => {
                const cat = classifyH1Participant(row);
                const badge = H1_BADGE_MAP[cat];
                return (
                  <tr key={row.studyId}>
                    <td>
                      <strong>{row.studyId}</strong>
                    </td>
                    <td>{row.stageReached}</td>
                    <td>{row.aInitialPct} %</td>
                    <td>{row.aActifPct} %</td>
                    <td>
                      {row.dAdaptPct} % ({row.mAdaptMinutes} min)
                    </td>
                    <td>
                      {row.c1Score} / {row.c2aScore} / {row.d1Score ?? '—'}
                    </td>
                    <td>
                      <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Tableau H2 par mécanisme social */}
      <Card
        padding="md"
        data-myrte-screen="Dashboard Chercheur (apps/admin)"
        data-myrte-type="card"
        data-myrte-label="Tableau H2 mécanismes sociaux"
      >
        <h2 className="proto-card-title">
          Décompte H2 par mécanisme (Exposés → Utilisateurs → D4)
        </h2>
        <div className="proto-table-wrap proto-mt-2">
          <table className="proto-table myrte-tabular">
            <thead>
              <tr>
                <th>Mécanisme social</th>
                <th>Exposés</th>
                <th>Utilisateurs</th>
                <th>D4a (Motiv.)</th>
                <th>D4b (Maintien)</th>
                <th>Pression</th>
                <th>Liaison séances</th>
              </tr>
            </thead>
            <tbody>
              {ADMIN_H2_MECHANISMS_SEED.map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>{row.label}</strong>
                  </td>
                  <td>{row.exposedCount}</td>
                  <td>{row.activeUsersCount}</td>
                  <td>{row.d4aFavorable}</td>
                  <td>{row.d4bFavorable}</td>
                  <td>{row.pressureCount}</td>
                  <td>{row.linkageNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Sankey cohorte (hors créateur) */}
      <Card padding="md">
        <div className="proto-inline-label">
          <BarChartIcon size={18} />
          <h2 className="proto-card-title">Flux cohorte démo (hors compte créateur Axel)</h2>
        </div>
        <SankeyChart
          summary={cohortSankey}
          viewportMode={viewportMode}
          selectedOutcome={selectedOutcome}
          onSelectOutcome={setSelectedOutcome}
        />
      </Card>

      {/* Custom Tags / Sports personnalisés remontés */}
      <Card padding="md" variant="subtle">
        <h2 className="proto-card-title">Étiquettes &amp; Sports personnalisés observés</h2>
        <div className="proto-chip-row proto-mt-2">
          {customTagsRollup.map((tag) => (
            <StatusBadge key={tag} tone="brand">
              {tag}
            </StatusBadge>
          ))}
        </div>
      </Card>
    </div>
  );
}
