import { useEffect, useRef, useState } from 'react';
import {
  getAdminNotificationHealth,
  getAdminRecentTechnicalEvents,
  getAdminTechnicalSummary,
  getAdminAssuranceLevel,
  getMyAdminRoles,
  resolveAdminTechnicalEvent,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '@myrte/domain';
import { useAuth } from '../auth/AuthProvider';
import { isCurrentAdminRequestScope, mayConsumeSensitiveAdminResult, type AdminRequestScope } from '../auth/admin-request-scope';
import { requireAdminRows, requireAdminSummary } from '../auth/admin-read-payload';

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

type TechnicalEvent = {
  event_id: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  source: string;
  error_code: string;
  app_version: string | null;
  occurred_at: string;
  resolved_at: string | null;
};

function formatAge(seconds: number) {
  if (seconds < 60) return `${seconds} s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min`;
  return `${Math.floor(seconds / 3600)} h ${Math.floor((seconds % 3600) / 60)} min`;
}

export function TechnicalPage() {
  const { user, session } = useAuth();
  const mountedRef = useRef(false);
  const resolvingLockRef = useRef(false);
  const refreshGenerationRef = useRef(0);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const [summary, setSummary] = useState<Summary | null>(null);
  const [notificationHealth, setNotificationHealth] = useState<NotificationHealth | null>(null);
  const [events,setEvents]=useState<TechnicalEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolvingId,setResolvingId]=useState<string|null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    const activeSession = sessionRef.current;
    if (!user || !activeSession) return;
    const scope: AdminRequestScope = {
      userId: user.id, accessToken: activeSession.access_token,
    };
    const generation = ++refreshGenerationRef.current;
    setLoading(true);
    setError(null);
    // A refresh is not evidence that the old data is still current.
    setSummary(null);
    setNotificationHealth(null);
    setEvents([]);
    try {
      const [summaryResult, notificationResult, eventResult] = await Promise.all([
        getAdminTechnicalSummary(supabase),
        getAdminNotificationHealth(supabase),
        getAdminRecentTechnicalEvents(supabase, 50),
      ]);
      if (generation !== refreshGenerationRef.current
        || !(await matchesCurrentAuth(scope))) return;

      if (summaryResult.error || notificationResult.error || eventResult.error) {
        setError('Impossible de charger toutes les données techniques.');
        // Avoid presenting a partial snapshot as a complete health report.
        return;
      }
      const summary = requireAdminSummary<Summary>(summaryResult.data);
      const health = requireAdminSummary<NotificationHealth>(notificationResult.data);
      const recentEvents = requireAdminRows<TechnicalEvent>(eventResult.data);
      if (!summary || !health) {
        setError('Impossible de confirmer l’état technique du système.');
        return;
      }
      setSummary(summary);
      setNotificationHealth(health);
      setEvents(recentEvents);
    } catch (cause) {
      if (generation === refreshGenerationRef.current
        && mountedRef.current && isCurrentAdminRequestScope(scope, sessionRef.current)) {
        setError(publicErrorMessage(cause, 'administration'));
      }
    } finally {
      if (generation === refreshGenerationRef.current && mountedRef.current
        && isCurrentAdminRequestScope(scope, sessionRef.current)) setLoading(false);
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    void refresh();
    return () => {
      mountedRef.current = false;
      refreshGenerationRef.current += 1;
    };
  }, []);

  async function matchesCurrentAuth(scope: AdminRequestScope): Promise<boolean> {
    if (!mountedRef.current || !isCurrentAdminRequestScope(scope, sessionRef.current)) {
      return false;
    }
    try {
      const { data, error: authError } = await supabase.auth.getSession();
      return !authError && mayConsumeSensitiveAdminResult(
        scope, sessionRef.current, data.session, mountedRef.current,
      );
    } catch {
      return false;
    }
  }

  async function resolveEvent(eventId: string) {
    if (resolvingLockRef.current || !user || !session) return;
    const scope: AdminRequestScope = {
      userId: user.id,
      accessToken: session.access_token,
    };
    resolvingLockRef.current = true;
    setResolvingId(eventId);
    setError(null);
    try {
      if (!(await matchesCurrentAuth(scope))) return;

      // Recheck AAL2 and the technical role after an awaited boundary.
      // The button being visible before logout is not an authorization.
      const assurance = await getAdminAssuranceLevel(supabase);
      if (!(await matchesCurrentAuth(scope))) return;
      if (assurance.error || assurance.data?.currentLevel !== 'aal2') {
        setError('Impossible de confirmer le niveau de sécurité requis.');
        return;
      }

      const roles = await getMyAdminRoles(supabase);
      if (!(await matchesCurrentAuth(scope))) return;
      if (roles.error || !roles.roles.includes('technical_admin')) {
        setError('Impossible de confirmer les droits techniques requis.');
        return;
      }

      const result = await resolveAdminTechnicalEvent(supabase, eventId);
      if (!(await matchesCurrentAuth(scope))) return;
      if (result.error) {
        setError(publicErrorMessage(result.error, 'administration'));
        return;
      }
      await refresh();
    } catch (cause) {
      if (mountedRef.current && isCurrentAdminRequestScope(scope, sessionRef.current)) {
        setError(publicErrorMessage(cause, 'administration'));
      }
    } finally {
      resolvingLockRef.current = false;
      if (mountedRef.current) setResolvingId(null);
    }
  }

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

    <section aria-labelledby="technical-events-title">
      <h2 id="technical-events-title">Événements techniques récents</h2>
      <p>Cette liste est volontairement limitée à des codes techniques génériques. Aucun utilisateur, endpoint Push ou texte métier n’y est affiché.</p>
      {!loading && !error && events.length === 0 ? <p>Aucun événement technique enregistré.</p> : null}
      {!loading && !error && events.length > 0 ? <ul>{events.map(event=><li key={event.event_id}>
        <strong>{event.severity}</strong> — {event.source} — <code>{event.error_code}</code> — {new Date(event.occurred_at).toLocaleString('fr-FR')}
        {event.app_version?` — version ${event.app_version}`:''}
        {event.resolved_at
          ? ` — résolu le ${new Date(event.resolved_at).toLocaleString('fr-FR')}`
          : <> {' '}<button type="button" disabled={resolvingId!==null} onClick={()=>void resolveEvent(event.event_id)}>
              {resolvingId===event.event_id?'Résolution…':'Marquer résolu'}
            </button></>}
      </li>)}</ul> : null}
    </section>
  </section>;
}
