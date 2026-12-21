import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getAdminNotificationHealth,
  getAdminRecentTechnicalEvents,
  getAdminTechnicalSummary,
  getAdminAssuranceLevel,
  getMyAdminRoles,
  resolveAdminTechnicalEvent,
} from '@myrte/database';
import { Page, ReadState } from '../ui/Page';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '@myrte/domain';
import { useAuth } from '../auth/AuthProvider';
import {
  isCurrentAdminRequestScope,
  mayConsumeSensitiveAdminResult,
  type AdminRequestScope,
} from '../auth/admin-request-scope';
import { requireAdminRows, requireAdminSummary } from '../auth/admin-read-payload';
import { useAdminRead } from '../auth/useAdminRead';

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

type TechnicalSnapshot = {
  summary: Summary;
  notificationHealth: NotificationHealth;
  events: TechnicalEvent[];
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
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<TechnicalSnapshot> => {
    const [summaryResult, notificationResult, eventResult] = await Promise.all([
      getAdminTechnicalSummary(supabase),
      getAdminNotificationHealth(supabase),
      getAdminRecentTechnicalEvents(supabase, 50),
    ]);
    if (summaryResult.error || notificationResult.error || eventResult.error) {
      throw new Error('admin_technical_incomplete_snapshot');
    }
    const summary = requireAdminSummary<Summary>(summaryResult.data);
    const notificationHealth = requireAdminSummary<NotificationHealth>(notificationResult.data);
    const events = requireAdminRows<TechnicalEvent>(eventResult.data);
    if (!summary || !notificationHealth) {
      throw new Error('admin_technical_missing_summary');
    }
    return { summary, notificationHealth, events };
  }, []);

  const { phase, data, error: readError, retry } = useAdminRead(load);
  const summary = phase === 'ready' ? data?.summary : null;
  const notificationHealth = phase === 'ready' ? data?.notificationHealth : null;
  const events = phase === 'ready' ? (data?.events ?? []) : [];

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  async function matchesCurrentAuth(scope: AdminRequestScope): Promise<boolean> {
    if (!mountedRef.current || !isCurrentAdminRequestScope(scope, sessionRef.current)) {
      return false;
    }
    try {
      const { data: auth, error } = await supabase.auth.getSession();
      return (
        !error &&
        mayConsumeSensitiveAdminResult(scope, sessionRef.current, auth.session, mountedRef.current)
      );
    } catch {
      return false;
    }
  }

  async function resolveEvent(eventId: string) {
    if (resolvingLockRef.current || !user || !session || phase !== 'ready') return;
    const scope: AdminRequestScope = {
      userId: user.id,
      accessToken: session.access_token,
    };
    resolvingLockRef.current = true;
    setResolvingId(eventId);
    setMutationError(null);
    try {
      if (!(await matchesCurrentAuth(scope))) return;

      // A button rendered under a prior session is not authorization.
      const assurance = await getAdminAssuranceLevel(supabase);
      if (!(await matchesCurrentAuth(scope))) return;
      if (assurance.error || assurance.data?.currentLevel !== 'aal2') {
        setMutationError('Impossible de confirmer le niveau de sécurité requis.');
        return;
      }

      const roles = await getMyAdminRoles(supabase);
      if (!(await matchesCurrentAuth(scope))) return;
      if (roles.error || !roles.roles.includes('technical_admin')) {
        setMutationError('Impossible de confirmer les droits techniques requis.');
        return;
      }

      const result = await resolveAdminTechnicalEvent(supabase, eventId);
      if (!(await matchesCurrentAuth(scope))) return;
      if (result.error) {
        setMutationError(publicErrorMessage(result.error, 'administration'));
        return;
      }

      // A mutation success must be confirmed by a fresh read, never by
      // changing the item locally or replaying the write automatically.
      retry();
    } catch (cause) {
      if (mountedRef.current && isCurrentAdminRequestScope(scope, sessionRef.current)) {
        setMutationError(publicErrorMessage(cause, 'administration'));
      }
    } finally {
      resolvingLockRef.current = false;
      if (mountedRef.current) setResolvingId(null);
    }
  }

  return (
    <Page
      id="technical-title"
      title="Technique"
      lead="L’appli et ses notifications fonctionnent-elles normalement ?"
    >
      {mutationError ? <p role="alert">{mutationError}</p> : null}
      <ReadState
        phase={phase}
        error={readError}
        onRetry={retry}
        loading="Chargement de l’état technique…"
        failed="Impossible de lire l’état technique."
        lines={3}
      />

      {phase === 'ready' && summary ? (
        <section aria-labelledby="technical-system-title">
          <h2 id="technical-system-title">Système</h2>
          <dl>
            <dt>Erreurs non résolues</dt>
            <dd>{summary.unresolved_error_count}</dd>
            <dt>Critiques sur 24 h</dt>
            <dd>{summary.critical_last_24h_count}</dd>
            <dt>Dernière version</dt>
            <dd>{summary.latest_release_version ?? 'Aucune'}</dd>
            <dt>Déploiement</dt>
            <dd>
              {summary.latest_release_deployed_at
                ? new Date(summary.latest_release_deployed_at).toLocaleString('fr-FR')
                : '—'}
            </dd>
          </dl>
        </section>
      ) : null}

      {phase === 'ready' && notificationHealth ? (
        <section aria-labelledby="technical-notifications-title">
          <h2 id="technical-notifications-title">Notifications</h2>
          <p>
            Ces métriques sont agrégées. Elles n’exposent ni utilisateur, ni contenu de
            notification, ni endpoint Push.
          </p>
          <dl>
            <dt>Envois en attente</dt>
            <dd>{notificationHealth.pending_count}</dd>
            <dt>Envois en cours</dt>
            <dd>{notificationHealth.processing_count}</dd>
            <dt>Nouvelles tentatives</dt>
            <dd>{notificationHealth.retrying_pending_count}</dd>
            <dt>Bloqués depuis plus de 10 min</dt>
            <dd>{notificationHealth.stale_processing_count}</dd>
            <dt>Envoyés sur 24 h</dt>
            <dd>{notificationHealth.sent_last_24h_count}</dd>
            <dt>Échecs sur 24 h</dt>
            <dd>{notificationHealth.failed_last_24h_count}</dd>
            <dt>Annulés sur 24 h</dt>
            <dd>{notificationHealth.cancelled_last_24h_count}</dd>
            <dt>Abonnements Push actifs</dt>
            <dd>{notificationHealth.active_push_subscriptions_count}</dd>
            <dt>Abonnements Push révoqués</dt>
            <dd>{notificationHealth.revoked_push_subscriptions_count}</dd>
            <dt>Retard du plus ancien envoi</dt>
            <dd>{formatAge(notificationHealth.oldest_pending_age_seconds)}</dd>
          </dl>
        </section>
      ) : null}

      <section aria-labelledby="technical-events-title">
        <h2 id="technical-events-title">Événements techniques récents</h2>
        <p>
          Cette liste est volontairement limitée à des codes techniques génériques. Aucun
          utilisateur, endpoint Push ou texte métier n’y est affiché.
        </p>
        {phase === 'ready' && events.length === 0 ? (
          <p>Aucun événement technique enregistré.</p>
        ) : null}
        {phase === 'ready' && events.length > 0 ? (
          <ul>
            {events.map((event) => (
              <li key={event.event_id}>
                <strong>{event.severity}</strong> — {event.source} — <code>{event.error_code}</code>{' '}
                — {new Date(event.occurred_at).toLocaleString('fr-FR')}
                {event.app_version ? ` — version ${event.app_version}` : ''}
                {event.resolved_at ? (
                  ` — résolu le ${new Date(event.resolved_at).toLocaleString('fr-FR')}`
                ) : (
                  <>
                    {' '}
                    <button
                      type="button"
                      className="btn line"
                      disabled={resolvingId !== null || phase !== 'ready'}
                      onClick={() => void resolveEvent(event.event_id)}
                    >
                      {resolvingId === event.event_id ? 'Résolution…' : 'Marquer résolu'}
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </Page>
  );
}
