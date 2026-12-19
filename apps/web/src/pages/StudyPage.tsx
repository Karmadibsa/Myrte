import { LoadingState } from '@myrte/ui';
import { useEffect, useRef, useState } from 'react';
import { WithdrawalChoice } from '../study/WithdrawalChoice';
import { getMyStudyActions, getMyStudyContext, withdrawFromStudy } from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import { isCurrentPrivateSession, type PrivateSessionScope } from '../lib/private-read-state';
import { visibleSessionView } from '../lib/session-scoped-view';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { StudyEnrollment } from '../study/StudyEnrollment';
import { StudyQuestionnaires } from '../study/StudyQuestionnaires';
import {
  requireStudyRead,
  confirmedStudyWithdrawal,
  type StudyParticipantContext,
  type StudyActionRow,
} from '../study/read-contract';

type StudyContext = StudyParticipantContext;
type StudyAction = StudyActionRow;

function safeStudyExternalUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

type StudyView = {
  userId: string | null;
  authSession: object | null;
  context: StudyContext | null;
  actions: StudyAction[];
  loading: boolean;
  busy: boolean;
  error: string | null;
  status: string | null;
};

function initialStudyView(userId: string | null, authSession: object | null): StudyView {
  return {
    userId,
    authSession,
    context: null,
    actions: [],
    loading: true,
    busy: false,
    error: null,
    status: null,
  };
}

export function StudyPage() {
  const { user, session } = useAuth();
  const userId = user?.id ?? null;
  const activeSessionRef = useRef(session);
  activeSessionRef.current = session;
  const [stored, setStored] = useState<StudyView>(() => initialStudyView(null, null));
  const [reloadKey, setReloadKey] = useState(0);
  const lifecycleRef = useRef(0);
  const actionLockRef = useRef(false);
  // The user's Auth session may rotate before React runs the old effect
  // cleanup. Never display the previous study code or actions in that frame.
  const visible = visibleSessionView(stored, userId, session, initialStudyView(userId, session));
  const { context, actions, loading, busy, error, status } = visible;

  function commit(owner: string, lifecycle: number, change: (current: StudyView) => StudyView) {
    if (lifecycleRef.current !== lifecycle) return;
    setStored((previous) =>
      lifecycleRef.current === lifecycle &&
      previous.userId === owner &&
      previous.authSession === activeSessionRef.current
        ? change(previous)
        : previous,
    );
  }

  async function isStillSameSession(scope: PrivateSessionScope, lifecycle: number) {
    if (
      lifecycleRef.current !== lifecycle ||
      !isCurrentPrivateSession(scope, activeSessionRef.current)
    )
      return false;
    try {
      const current = await supabase.auth.getSession();
      return (
        lifecycleRef.current === lifecycle &&
        isCurrentPrivateSession(scope, activeSessionRef.current) &&
        !current.error &&
        isCurrentPrivateSession(scope, current.data.session)
      );
    } catch {
      return false;
    }
  }

  useEffect(() => {
    const lifecycle = ++lifecycleRef.current;
    actionLockRef.current = false;
    setStored(initialStudyView(userId, session));
    if (!userId || !session)
      return () => {
        if (lifecycleRef.current === lifecycle) ++lifecycleRef.current;
      };
    let active = true;
    const scope = { ownerId: userId, accessToken: session.access_token };
    void (async () => {
      try {
        if (!(await isStillSameSession(scope, lifecycle))) {
          commit(userId, lifecycle, (previous) => ({
            ...previous,
            loading: false,
            error: 'La session a changé. Reconnectez-vous pour vérifier votre participation.',
          }));
          return;
        }
        const [contextResult, actionResult] = await Promise.all([
          getMyStudyContext(supabase),
          getMyStudyActions(supabase),
        ]);
        if (!active) return;
        if (!(await isStillSameSession(scope, lifecycle))) {
          commit(userId, lifecycle, (previous) => ({
            ...previous,
            context: null,
            actions: [],
            loading: false,
            error: 'La session a changé. Reconnectez-vous pour vérifier votre participation.',
          }));
          return;
        }
        if (contextResult.error || actionResult.error) {
          commit(userId, lifecycle, (previous) => ({
            ...previous,
            context: null,
            actions: [],
            loading: false,
            error: publicErrorMessage(contextResult.error ?? actionResult.error, 'study'),
          }));
          return;
        }
        const confirmed = requireStudyRead(contextResult.data, actionResult.data);
        commit(userId, lifecycle, (previous) => ({
          ...previous,
          ...confirmed,
          error: null,
          loading: false,
        }));
      } catch (cause) {
        if (active)
          commit(userId, lifecycle, (previous) => ({
            ...previous,
            context: null,
            actions: [],
            loading: false,
            error: publicErrorMessage(cause, 'study'),
          }));
      }
    })();
    return () => {
      active = false;
      if (lifecycleRef.current === lifecycle) ++lifecycleRef.current;
    };
  }, [userId, session, reloadKey]);

  async function onWithdraw() {
    if (!userId || busy || loading || !context || context.withdrawn_at || actionLockRef.current)
      return;
    if (!session) return;
    // Capture the account/session BEFORE opening the native confirmation:
    // another tab can sign out or switch accounts while it remains open.
    const owner = userId;
    const lifecycle = lifecycleRef.current;
    const scope = { ownerId: owner, accessToken: session.access_token };
    if (
      !window.confirm(
        'Vous allez vous retirer de l’étude. Votre compte Myrte ne sera pas supprimé. Vous choisirez ensuite si vos réponses déjà données sont supprimées ou conservées sous un code ; sans choix sous 30 jours, elles seront supprimées. Vous ne pourrez pas revenir dans l’étude. Continuer ?',
      )
    )
      return;
    if (!(await isStillSameSession(scope, lifecycle))) return;

    actionLockRef.current = true;
    commit(owner, lifecycle, (previous) => ({
      ...previous,
      busy: true,
      error: null,
      status: null,
    }));
    try {
      if (!(await isStillSameSession(scope, lifecycle))) return;
      const result = await withdrawFromStudy(supabase);
      // A request already accepted cannot be undone on logout, but no old
      // result may update another session's private UI.
      if (!(await isStillSameSession(scope, lifecycle))) return;
      if (result.error) {
        commit(owner, lifecycle, (previous) => ({
          ...previous,
          error: publicErrorMessage(result.error, 'study'),
        }));
        return;
      }

      const withdrawnAt = confirmedStudyWithdrawal(result.data);
      if (!withdrawnAt) {
        commit(owner, lifecycle, (previous) => ({
          ...previous,
          error:
            'Le serveur n’a pas confirmé le retrait. Rechargez l’espace Étude pour vérifier son état.',
        }));
        return;
      }

      // Preserve a confirmed withdrawal even if the follow-up reads fail.
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        context: previous.context
          ? { ...previous.context, withdrawn_at: withdrawnAt }
          : previous.context,
        actions: previous.actions.map((action) =>
          action.status === 'upcoming' || action.status === 'available'
            ? { ...action, status: 'skipped' }
            : action,
        ),
        status: 'Votre retrait de l’étude est enregistré. Votre compte Myrte reste actif.',
      }));

      if (!(await isStillSameSession(scope, lifecycle))) return;
      const [contextResult, actionResult] = await Promise.all([
        getMyStudyContext(supabase),
        getMyStudyActions(supabase),
      ]);
      if (!(await isStillSameSession(scope, lifecycle))) return;
      if (contextResult.error || actionResult.error) {
        commit(owner, lifecycle, (previous) => ({
          ...previous,
          error: publicErrorMessage(contextResult.error ?? actionResult.error, 'study'),
        }));
        return;
      }
      const confirmedSnapshot = requireStudyRead(contextResult.data, actionResult.data);
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        ...confirmedSnapshot,
      }));
    } catch (cause) {
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        error: publicErrorMessage(cause, 'study'),
      }));
    } finally {
      if (lifecycleRef.current === lifecycle) actionLockRef.current = false;
      commit(owner, lifecycle, (previous) => ({ ...previous, busy: false }));
    }
  }

  if (loading) return <LoadingState label="Chargement de l’espace Étude…" />;
  if (error && !context)
    return (
      <section aria-labelledby="study-title">
        <h1 id="study-title">Étude</h1>
        <p role="alert">{error}</p>
        <button type="button" onClick={() => setReloadKey((value) => value + 1)}>
          Réessayer le chargement de l’étude
        </button>
      </section>
    );
  if (!context)
    return (
      <section>
        <h1>Étude</h1>
        <p>Ce compte ne participe pas actuellement à l’expérimentation.</p>
        <StudyEnrollment onJoined={() => setReloadKey((value) => value + 1)} />
      </section>
    );

  const available = actions.filter((action) => action.status === 'available');
  return (
    <section aria-labelledby="study-title">
      <h1 id="study-title">Étude</h1>
      <p>Cet espace est temporaire et séparé des fonctions permanentes de Myrte.</p>
      {error ? (
        <div>
          <p role="alert">{error}</p>
          <button type="button" onClick={() => setReloadKey((value) => value + 1)}>
            Réessayer le chargement de l’étude
          </button>
        </div>
      ) : null}
      <dl>
        <dt>Code participant</dt>
        <dd>{context.participant_code}</dd>
        <dt>Version de l’étude</dt>
        <dd>{context.study_version}</dd>
        <dt>Version de Myrte à l’entrée</dt>
        <dd>{context.app_version_at_entry}</dd>
        <dt>Participation</dt>
        <dd>
          {context.withdrawn_at ? 'Retirée' : context.study_completed_at ? 'Terminée' : 'En cours'}
        </dd>
      </dl>
      {context.withdrawn_at ? null : <StudyQuestionnaires />}
      {actions.length > 0 ? (
        <>
          <h2>À faire</h2>
          {available.length === 0 ? (
            <p>Aucune action de recherche n’est demandée pour le moment.</p>
          ) : (
            <ul>
              {available.map((action) => {
                const externalUrl = safeStudyExternalUrl(action.external_url);
                return (
                  <li key={action.action_id}>
                    <strong>{action.action_type}</strong>
                    {action.due_at
                      ? ` — échéance ${new Date(action.due_at).toLocaleString('fr-FR')}`
                      : ''}
                    {externalUrl ? (
                      <>
                        {' '}
                        —{' '}
                        <a href={externalUrl} target="_blank" rel="noopener noreferrer">
                          Ouvrir le formulaire ou l’information
                        </a>
                      </>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
          <h2>Étapes</h2>
          <ul>
            {actions.map((action) => (
              <li key={action.action_id}>
                {action.action_type} — {action.status}
                {action.completed_at
                  ? ` — terminé le ${new Date(action.completed_at).toLocaleDateString('fr-FR')}`
                  : ''}
              </li>
            ))}
          </ul>
          <p>
            <small>
              Une action externe n’est pas marquée terminée simplement parce que vous avez ouvert
              son lien.
            </small>
          </p>
        </>
      ) : null}
      <h2>Participation à l’étude</h2>
      {status ? <p role="status">{status}</p> : null}
      {context.withdrawn_at ? (
        <>
          <p>
            Votre participation à l’étude est retirée. Votre compte Myrte reste utilisable
            normalement.
          </p>
          <WithdrawalChoice />
        </>
      ) : (
        <>
          <p>
            Vous pouvez quitter l’étude sans supprimer votre compte Myrte. Les étapes de recherche
            futures ne seront alors plus proposées.
          </p>
          <p>
            Après votre retrait, vous choisirez de supprimer vos réponses déjà données ou de les
            garder sous un code. Le retrait lui-même est définitif.
          </p>
          <button type="button" disabled={busy} onClick={() => void onWithdraw()}>
            {busy ? 'Enregistrement…' : 'Me retirer de l’étude'}
          </button>
        </>
      )}
    </section>
  );
}
