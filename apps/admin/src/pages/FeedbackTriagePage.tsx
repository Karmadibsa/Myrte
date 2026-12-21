import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getAdminAssuranceLevel,
  getAdminFeedbackReports,
  getMyAdminRoles,
  updateAdminFeedbackReportStatus,
  type FeedbackReportRow,
  type FeedbackStatus,
} from '@myrte/database';
import { publicErrorMessage } from '@myrte/domain';
import { useAuth } from '../auth/AuthProvider';
import {
  isCurrentAdminRequestScope,
  mayConsumeSensitiveAdminResult,
  type AdminRequestScope,
} from '../auth/admin-request-scope';
import { useAdminRead } from '../auth/useAdminRead';
import { Page, ReadState } from '../ui/Page';
import { supabase } from '../lib/supabase';
import {
  FEEDBACK_FILTER_OPTIONS,
  FEEDBACK_SEVERITY_LABELS,
  FEEDBACK_STATUS_LABELS,
  requireAdminFeedbackReports,
  summarizeFeedbackReports,
  type FeedbackFilter,
} from './admin-feedback-triage';

export function FeedbackTriagePage() {
  const { user, session } = useAuth();
  const mountedRef = useRef(false);
  const updatingLockRef = useRef(false);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const [filter, setFilter] = useState<FeedbackFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const load = useCallback(async (): Promise<FeedbackReportRow[]> => {
    const result = await getAdminFeedbackReports(supabase, {
      status: filter === 'all' ? null : filter,
      limit: 100,
    });
    if (result.error) throw result.error;
    return requireAdminFeedbackReports(result.data);
  }, [filter]);

  const { phase, data, error: readError, retry } = useAdminRead(load, filter);
  const reports = phase === 'ready' ? (data ?? []) : [];
  const counts = summarizeFeedbackReports(reports);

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

  async function updateStatus(reportId: string, nextStatus: FeedbackStatus) {
    if (updatingLockRef.current || !user || !session || phase !== 'ready') return;
    const scope: AdminRequestScope = {
      userId: user.id,
      accessToken: session.access_token,
    };
    updatingLockRef.current = true;
    setBusyId(reportId);
    setMutationError(null);
    setStatusMessage(null);
    try {
      if (!(await matchesCurrentAuth(scope))) return;

      const assurance = await getAdminAssuranceLevel(supabase);
      if (!(await matchesCurrentAuth(scope))) return;
      if (assurance.error || assurance.data?.currentLevel !== 'aal2') {
        setMutationError('Impossible de confirmer le niveau de sécurité requis.');
        return;
      }

      const roles = await getMyAdminRoles(supabase);
      if (!(await matchesCurrentAuth(scope))) return;
      const canTriage =
        !roles.error &&
        (roles.roles.includes('researcher_admin') || roles.roles.includes('technical_admin'));
      if (!canTriage) {
        setMutationError('Impossible de confirmer les droits d’administration requis.');
        return;
      }

      const result = await updateAdminFeedbackReportStatus(supabase, {
        reportId,
        status: nextStatus,
      });
      if (!(await matchesCurrentAuth(scope))) return;
      if (result.error) {
        setMutationError(publicErrorMessage(result.error, 'administration'));
        return;
      }

      setStatusMessage(`Statut mis à jour : ${FEEDBACK_STATUS_LABELS[nextStatus]}.`);
      retry();
    } catch (cause) {
      if (mountedRef.current && isCurrentAdminRequestScope(scope, sessionRef.current)) {
        setMutationError(publicErrorMessage(cause, 'administration'));
      }
    } finally {
      updatingLockRef.current = false;
      if (mountedRef.current) setBusyId(null);
    }
  }

  return (
    <Page
      id="feedback-triage-title"
      title="Retours testeurs"
      lead="Les bugs et les idées envoyés depuis l’appli, sans identifiant personnel."
    >
      <section aria-label="File des retours">
        {phase === 'ready' ? (
          <dl className="facts" aria-label="Résumé des retours affichés">
            <div>
              <dt>Ouverts</dt>
              <dd>{counts.open}</dd>
            </div>
            <div>
              <dt>Bugs</dt>
              <dd>{counts.bugs}</dd>
            </div>
            <div>
              <dt>Idées</dt>
              <dd>{counts.ideas}</dd>
            </div>
            <div>
              <dt>Affichés</dt>
              <dd>{counts.total}</dd>
            </div>
          </dl>
        ) : null}

        <div className="admin-filter-row" role="group" aria-label="Filtrer par statut">
          {FEEDBACK_FILTER_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={filter === option.value ? 'btn admin-pill active' : 'btn line admin-pill'}
              aria-pressed={filter === option.value}
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>

        {mutationError ? <p role="alert">{mutationError}</p> : null}
        {statusMessage ? <p role="status">{statusMessage}</p> : null}
        <ReadState
          phase={phase}
          error={readError}
          onRetry={retry}
          loading="Chargement des retours…"
          failed="Impossible de charger les retours testeurs."
          lines={3}
        />

        {phase === 'ready' && reports.length === 0 ? (
          <p>Aucun retour dans cette file pour le moment.</p>
        ) : null}

        {phase === 'ready' && reports.length > 0 ? (
          <ul className="admin-feedback-list">
            {reports.map((report) => {
              const busy = busyId === report.id;
              return (
                <li key={report.id} className="admin-feedback-item">
                  <div className="admin-feedback-meta">
                    <span className={`admin-badge kind-${report.kind}`}>
                      {report.kind === 'bug' ? 'Bug' : 'Idée'}
                    </span>
                    <span className="admin-badge">{FEEDBACK_SEVERITY_LABELS[report.severity]}</span>
                    <span className="admin-badge">{FEEDBACK_STATUS_LABELS[report.status]}</span>
                    <span className="admin-feedback-route">
                      {report.category} · <code>{report.route_path}</code>
                    </span>
                    <span className="admin-feedback-date">
                      {new Date(report.created_at).toLocaleString('fr-FR')}
                    </span>
                  </div>

                  <p className="admin-feedback-summary">{report.summary}</p>

                  <div className="admin-feedback-actions">
                    {report.status !== 'triaged' ? (
                      <button
                        type="button"
                        className="btn line admin-action-btn"
                        disabled={busy || busyId !== null}
                        onClick={() => void updateStatus(report.id, 'triaged')}
                      >
                        Passer en cours
                      </button>
                    ) : null}
                    {report.status !== 'resolved' ? (
                      <button
                        type="button"
                        className="btn line admin-action-btn"
                        disabled={busy || busyId !== null}
                        onClick={() => void updateStatus(report.id, 'resolved')}
                      >
                        Marquer résolu
                      </button>
                    ) : null}
                    {report.status !== 'wontfix' ? (
                      <button
                        type="button"
                        className="btn line admin-action-btn"
                        disabled={busy || busyId !== null}
                        onClick={() => void updateStatus(report.id, 'wontfix')}
                      >
                        Écarter
                      </button>
                    ) : null}
                    {report.status !== 'new' ? (
                      <button
                        type="button"
                        className="btn line admin-action-btn"
                        disabled={busy || busyId !== null}
                        onClick={() => void updateStatus(report.id, 'new')}
                      >
                        Rouvrir
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>
    </Page>
  );
}
