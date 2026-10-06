import { useEffect, useState } from 'react';
import { getAdminNotificationHealth, getAdminTechnicalSummary } from '@myrte/database';
import { supabase } from '../lib/supabase';

type Summary = {
  unresolved_error_count: number;
  critical_last_24h_count: number;
  latest_release_version: string | null;
  latest_release_deployed_at: string | null;
};

type NotificationHealth = {
  pending_count: number;
  processing_count: number;
  retrying_pending_count: number;
  stale_processing_count: number;
  sent_last_24h_count: number;
  failed_last_24h_count: number;
  cancelled_last_24h_count: number;
  active_push_subscriptions_count: number;
  revoked_push_subscriptions_count: number;
  oldest_pending_age_seconds: number;
};

function formatAge(seconds: number) {
  if (seconds < 60) return `${seconds} s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min`;
  return `${Math.floor(seconds / 3600)} h ${Math.floor((seconds % 3600) / 60)} min`;
}

export function TechnicalPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [notificationHealth, setNotificationHealth] = useState<NotificationHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void Promise.all([
      getAdminTechnicalSummary(supabase),
      getAdminNotificationHealth(supabase),
    ]).then(([summaryResult, notificationResult]) => {
      if (summaryResult.error) setError(summaryResult.error.message);
      else setSummary((((summaryResult.data ?? [])[0] ?? null) as Summary | null));

      if (notificationResult.error) setError(notificationResult.error.message);
      else setNotificationHealth((((notificationResult.data ?? [])[0] ?? null) as NotificationHealth | null));

      setLoading(false);
    });
  }, []);

  return <section>
    <h1>Technique</h1>
    {error ? <p role="alert">{error}</p> : null}
    {loading ? <p role="status">Chargement…</p> : null}

    {summary ? <section aria-labelledby="technical-system-title">
      <h2 id="technical-system-title">Système</h2>
      <dl>
        <dt>Erreurs non résolues</dt><dd>{summary.unresolved_error_count}</dd>
        <dt>Critiques sur 24 h</dt><dd>{summary.critical_last_24h_count}</dd>
        <dt>Dernière version</dt><dd>{summary.latest_release_version ?? 'Aucune'}</dd>
        <dt>Déploiement</dt><dd>{summary.latest_release_deployed_at ? new Date(summary.latest_release_deployed_at).toLocaleString('fr-FR') : '—'}</dd>
      </dl>
    </section> : null}

    {notificationHealth ? <section aria-labelledby="technical-notifications-title">
      <h2 id="technical-notifications-title">Notifications</h2>
      <p>Ces métriques sont agrégées. Elles n’exposent ni utilisateur, ni contenu de notification, ni endpoint Push.</p>
      <dl>
        <dt>Jobs en attente</dt><dd>{notificationHealth.pending_count}</dd>
        <dt>Jobs en cours</dt><dd>{notificationHealth.processing_count}</dd>
        <dt>Jobs en retry</dt><dd>{notificationHealth.retrying_pending_count}</dd>
        <dt>Claims bloqués &gt; 10 min</dt><dd>{notificationHealth.stale_processing_count}</dd>
        <dt>Envoyés sur 24 h</dt><dd>{notificationHealth.sent_last_24h_count}</dd>
        <dt>Échecs sur 24 h</dt><dd>{notificationHealth.failed_last_24h_count}</dd>
        <dt>Annulés sur 24 h</dt><dd>{notificationHealth.cancelled_last_24h_count}</dd>
        <dt>Abonnements Push actifs</dt><dd>{notificationHealth.active_push_subscriptions_count}</dd>
        <dt>Abonnements Push révoqués</dt><dd>{notificationHealth.revoked_push_subscriptions_count}</dd>
        <dt>Retard du plus ancien job dû</dt><dd>{formatAge(notificationHealth.oldest_pending_age_seconds)}</dd>
      </dl>
    </section> : null}
  </section>;
}
