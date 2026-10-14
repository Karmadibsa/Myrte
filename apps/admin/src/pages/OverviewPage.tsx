import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getAdminCohortOverview, getAdminTechnicalSummary, getMyAdminRoles, type AdminRole } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '@myrte/domain';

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

export function OverviewPage() {
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [cohort, setCohort] = useState<CohortOverview | null>(null);
  const [technical, setTechnical] = useState<TechnicalSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const roleResult = await getMyAdminRoles(supabase);
        if (roleResult.error) { setError(publicErrorMessage(roleResult.error, 'administration')); return; }
        setRoles(roleResult.roles);
        const requests: Promise<void>[] = [];
        if (roleResult.roles.includes('researcher_admin')) requests.push((async () => {
          const result = await getAdminCohortOverview(supabase);
          if (result.error) setError(publicErrorMessage(result.error, 'administration'));
          else setCohort((((result.data ?? [])[0] ?? null) as CohortOverview | null));
        })());
        if (roleResult.roles.includes('technical_admin')) requests.push((async () => {
          const result = await getAdminTechnicalSummary(supabase);
          if (result.error) setError(publicErrorMessage(result.error, 'administration'));
          else setTechnical((((result.data ?? [])[0] ?? null) as TechnicalSummary | null));
        })());
        await Promise.all(requests);
      } catch (cause) {
        setError(publicErrorMessage(cause, 'administration'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <p role="status">Chargement de l’administration…</p>;
  return <section aria-labelledby="overview-title">
    <h1 id="overview-title">Vue d’ensemble</h1>
    {error ? <p role="alert">{error}</p> : null}
    <p>Rôles actifs avec AAL2 : {roles.join(', ') || 'aucun'}.</p>
    {cohort ? <section aria-labelledby="cohort-title"><h2 id="cohort-title">Recherche</h2><dl>
      <dt>Participants</dt><dd>{cohort.participants_count}</dd>
      <dt>Onboarding terminé</dt><dd>{cohort.onboarding_completed_count}</dd>
      <dt>Actifs sur 7 jours</dt><dd>{cohort.active_last_7_days_count}</dd>
      <dt>Bilans hebdomadaires sur 7 jours</dt><dd>{cohort.weekly_reviews_last_7_days_count}</dd>
      <dt>Séances sur 7 jours</dt><dd>{cohort.sessions_last_7_days_count}</dd>
      <dt>Tendances sur 42 jours</dt><dd>{cohort.trends_last_42_days_count}</dd>
      <dt>Encouragements sur 42 jours</dt><dd>{cohort.encouragements_last_42_days_count}</dd>
      <dt>Demandes de soutien sur 42 jours</dt><dd>{cohort.support_requests_last_42_days_count}</dd>
    </dl><p><Link to="/participants">Voir les participants pseudonymisés</Link></p></section> : null}
    {technical ? <section aria-labelledby="technical-summary-title"><h2 id="technical-summary-title">Technique</h2><dl>
      <dt>Erreurs non résolues</dt><dd>{technical.unresolved_error_count}</dd>
      <dt>Critiques sur 24 h</dt><dd>{technical.critical_last_24h_count}</dd>
      <dt>Dernière version</dt><dd>{technical.latest_release_version ?? 'Aucune'}</dd>
      <dt>Déployée le</dt><dd>{technical.latest_release_deployed_at ? new Date(technical.latest_release_deployed_at).toLocaleString('fr-FR') : '—'}</dd>
    </dl><p><Link to="/technique">Voir la vue technique</Link></p></section> : null}
  </section>;
}
