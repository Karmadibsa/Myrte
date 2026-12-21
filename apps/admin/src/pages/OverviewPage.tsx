import { useCallback } from 'react';
import { Link } from 'react-router';
import { getAdminCohortOverview, getAdminTechnicalSummary } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAdminRoles } from '../auth/AdminAal2Gate';
import { useAdminRead } from '../auth/useAdminRead';
import { requireAdminSummary } from '../auth/admin-read-payload';
import { Page, ReadState } from '../ui/Page';
import { ResearchHome } from './ResearchHome';

type CohortOverview = {
  participants_count: number;
  onboarding_completed_count: number;
  active_last_7_days_count: number;
  weekly_reviews_last_7_days_count: number;
  sessions_last_7_days_count: number;
  trends_last_42_days_count: number;
  encouragements_last_42_days_count: number;
  support_requests_last_42_days_count: number;
};
type TechnicalSummary = {
  unresolved_error_count: number;
  critical_last_24h_count: number;
  latest_release_version: string | null;
  latest_release_deployed_at: string | null;
};

type OverviewData = {
  cohort: CohortOverview | null;
  technical: TechnicalSummary | null;
};

export function OverviewPage() {
  // The parent gate already confirmed these roles at AAL2. Do not issue a
  // separate role request that might race and display an obsolete role list.
  const roles = useAdminRoles();
  const researcher = roles.includes('researcher_admin');
  const technician = roles.includes('technical_admin');
  const load = useCallback(async (): Promise<OverviewData> => {
    if (!researcher && !technician) throw new Error('admin_roles_required');
    const [cohortResult, technicalResult] = await Promise.all([
      researcher ? getAdminCohortOverview(supabase) : Promise.resolve(null),
      technician ? getAdminTechnicalSummary(supabase) : Promise.resolve(null),
    ]);
    if (cohortResult?.error) throw cohortResult.error;
    if (technicalResult?.error) throw technicalResult.error;
    return {
      cohort: researcher ? requireAdminSummary<CohortOverview>(cohortResult?.data) : null,
      technical: technician ? requireAdminSummary<TechnicalSummary>(technicalResult?.data) : null,
    };
  }, [researcher, technician]);
  const { phase, data, error, retry } = useAdminRead(load);
  const cohort = phase === 'ready' ? data?.cohort : null;
  const technical = phase === 'ready' ? data?.technical : null;

  const details = (
    <>
      <ReadState
        phase={phase}
        error={error}
        onRetry={retry}
        loading="Chargement du détail…"
        failed="Impossible de charger la vue d’ensemble."
        lines={2}
      />
      {phase === 'ready' && !cohort && !technical ? (
        <p>Aucune donnée récapitulative disponible.</p>
      ) : null}
      {cohort ? (
        <details className="card home-detail">
          <summary>Activité de la cohorte en chiffres</summary>
          <dl className="admin-kpi-grid">
            <div className="admin-kpi-card">
              <dt>Participants</dt>
              <dd>{cohort.participants_count}</dd>
            </div>
            <div className="admin-kpi-card">
              <dt>Prise en main terminée</dt>
              <dd>{cohort.onboarding_completed_count}</dd>
            </div>
            <div className="admin-kpi-card">
              <dt>Actifs sur 7 jours</dt>
              <dd>{cohort.active_last_7_days_count}</dd>
            </div>
            <div className="admin-kpi-card">
              <dt>Bilans hebdomadaires sur 7 jours</dt>
              <dd>{cohort.weekly_reviews_last_7_days_count}</dd>
            </div>
            <div className="admin-kpi-card">
              <dt>Séances sur 7 jours</dt>
              <dd>{cohort.sessions_last_7_days_count}</dd>
            </div>
            <div className="admin-kpi-card">
              <dt>Tendances sur 42 jours</dt>
              <dd>{cohort.trends_last_42_days_count}</dd>
            </div>
            <div className="admin-kpi-card">
              <dt>Encouragements sur 42 jours</dt>
              <dd>{cohort.encouragements_last_42_days_count}</dd>
            </div>
            <div className="admin-kpi-card">
              <dt>Demandes de soutien sur 42 jours</dt>
              <dd>{cohort.support_requests_last_42_days_count}</dd>
            </div>
          </dl>
        </details>
      ) : null}
      {technical ? (
        <section aria-labelledby="technical-summary-title">
          <h2 id="technical-summary-title">Technique</h2>
          <dl className="admin-kpi-grid">
            <div className="admin-kpi-card">
              <dt>Erreurs non résolues</dt>
              <dd>{technical.unresolved_error_count}</dd>
            </div>
            <div className="admin-kpi-card">
              <dt>Critiques sur 24 h</dt>
              <dd>{technical.critical_last_24h_count}</dd>
            </div>
            <div className="admin-kpi-card">
              <dt>Dernière version</dt>
              <dd>{technical.latest_release_version ?? 'Aucune'}</dd>
            </div>
            <div className="admin-kpi-card">
              <dt>Déployée le</dt>
              <dd>
                {technical.latest_release_deployed_at
                  ? new Date(technical.latest_release_deployed_at).toLocaleString('fr-FR')
                  : '—'}
              </dd>
            </div>
          </dl>
          <p>
            <Link to="/technique">Voir la vue technique</Link>
          </p>
        </section>
      ) : null}
    </>
  );
  return researcher ? (
    <>
      <ResearchHome />
      {details}
    </>
  ) : (
    <Page id="overview-title" title="Vue d’ensemble">
      {details}
    </Page>
  );
}
