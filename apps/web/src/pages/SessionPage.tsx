import {
  CheckIcon,
  ChevronLeftIcon,
  LoadingState,
  ScaleSlider,
  StatusMark,
  type MarkState,
} from '@myrte/ui';
import { useEffect, useRef, useState } from 'react';
import { HomePlanBCard } from '../home/HomePlanBCard';
import { formatDayLabel, formatPlanned, formatPlannedWeek } from '../lib/format-planned';
import { useLocation, useNavigate, useParams } from 'react-router';
import { Link } from '../app/Link';

/** Retour vers l'écran d'origine (Aujourd'hui, Ma semaine, Historique), sinon l'Historique. */
function originOf(state: unknown): { to: string; label: string } {
  const from = (state as { from?: { to?: unknown; label?: unknown } } | null)?.from;
  const allowed = ['/accueil', '/semaine', '/suivi/historique'];
  if (
    from &&
    typeof from.to === 'string' &&
    allowed.includes(from.to) &&
    typeof from.label === 'string'
  )
    return { to: from.to, label: from.label };
  return { to: '/suivi/historique', label: 'Historique' };
}

type Intent = 'done' | 'planb' | 'replace' | null;
function intentOf(state: unknown): Intent {
  const intent = (state as { intent?: unknown } | null)?.intent;
  return intent === 'done' || intent === 'planb' || intent === 'replace' ? intent : null;
}
import {
  addMySessionMeasures,
  getReasonCatalog,
  getSession,
  getSessionDetail,
  getSystemAndOwnActivityTypes,
  recordSessionResult,
  setMySessionCompany,
  type SessionCompany,
  type SessionMeasures,
} from '@myrte/database';
import {
  DAY_CONDITIONS,
  isDoneResult,
  recordSessionResultSchema,
  toggleDayCondition,
  type RecordSessionResultInput,
} from '@myrte/domain';
import { CompanyPills } from '../session/CompanyPills';
import { replacementOf, replacementPatch } from '../session/replace-planned';
import { SessionAudience } from '../session/SessionAudience';
import { SessionHelpLinks } from '../session/SessionHelpLinks';
import { todayInZone } from '../trends/weekly-bars';
import { SessionLabels } from '../labels/SessionLabels';
import { DistanceField } from '../lib/DistanceField';
import { distanceText } from '../lib/distance';
import { KeepMore } from '../routine/KeepMore';
import { MeasuresAfterResult } from '../session/MeasuresAfterResult';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { confirmedOwnSessionResultReceipt } from '../lib/session-result-receipt';
import {
  requireCompletedSessionDetail,
  type SessionDetail,
} from '../session/session-detail-contract';
import { isConfirmedOfflineReplay } from '../offline/replay-confirmation';
import { useAuth } from '../auth/AuthProvider';
import { authSessionInstanceKey } from '../lib/auth-session-instance';
import { inspectLocalDraft } from '../offline/draft-restore-validation';
import {
  clearExpiredLocalData,
  getDraft,
  isDraftRevisionCurrent,
  removeDraftGuarded,
  saveDraftGuarded,
} from '../offline/drafts';
import {
  addMeasuresToQueuedResult,
  isOfflineMutationIdentityCollision,
  queueOfflineMutation,
} from '../offline/mutations';
import { getUnsettledSessionResultStatus } from '../offline/session-result-queue';
import type { OfflineMutationStatus } from '../offline/drafts';
import {
  isUncertainNetworkFailure,
  saveUncertainSubmissionLocally,
} from '../offline/network-fallback';
import {
  initialSessionResultFormDraft,
  readSessionResultFormDraft,
  sessionResultFormDraftId,
  toSessionResultInput,
  type SessionResultFormDraft,
} from '../offline/session-result-form-draft';

type SessionRow = {
  id: string;
  user_id: string;
  updated_at: string;
  origin: 'planned' | 'spontaneous';
  result_status: string | null;
  planned_date: string | null;
  planned_time: string | null;
  planned_duration_minutes?: number | null;
  planned_distance_meters?: number | null;
  plan_b_description?: string | null;
  activity_type_id: string;
};

/** Les issues enregistrées par l'étude : distinctes, dans cet ordre, sans choix d'avance. */
const OUTCOMES: readonly {
  value: SessionResultFormDraft['status'];
  label: string;
  hint: string;
  mark: MarkState;
}[] = [
  {
    value: 'completed_as_planned',
    label: 'Réalisée comme prévu',
    hint: 'Le moment et l’activité prévus',
    mark: 'done',
  },
  {
    value: 'completed_plus',
    label: 'J’ai fait plus',
    hint: 'Plus long ou plus loin que prévu',
    mark: 'done',
  },
  {
    value: 'completed_adapted',
    label: 'Réalisée avec adaptation',
    hint: 'Faite, mais autrement',
    mark: 'adapted',
  },
  { value: 'moved', label: 'Déplacée / reportée', hint: 'À un autre moment', mark: 'planned' },
  {
    value: 'rest_decision',
    label: 'Repos choisi',
    hint: 'Lever le pied fait partie du rythme',
    mark: 'rest',
  },
  { value: 'cancelled', label: 'Annulée', hint: 'Elle n’a pas eu lieu', mark: 'cancelled' },
];

type Reason = { id: number; key: string; label_fr: string };
type Activity = { id: string; label: string };

const resultLabels: Record<Exclude<SessionDetail['result_status'], null>, string> = {
  completed_as_planned: 'Réalisée comme prévu',
  completed_plus: 'Réalisée, et plus que prévu',
  completed_adapted: 'Réalisée avec adaptation',
  completed_spontaneous: 'Réalisée spontanément',
  rest_decision: 'Repos choisi',
  cancelled: 'Annulée',
};

function distanceLabel(meters: number | null, activityLabel?: string | null) {
  return meters === null ? null : distanceText(meters, activityLabel);
}

type Planned = Pick<SessionRow, 'planned_duration_minutes' | 'planned_distance_meters'>;

/** Même règle que le serveur : une mesure dépasse ce qui était prévu, ou rien n'était prévu. */
function didMoreThanPlanned(input: RecordSessionResultInput, planned: Planned): boolean {
  const { actualDurationMinutes: minutes, actualDistanceMeters: meters } = input;
  return (
    (minutes != null && minutes > (planned.planned_duration_minutes ?? 0)) ||
    (meters != null && meters > (planned.planned_distance_meters ?? 0))
  );
}

function moreThanPlannedHint(planned: Planned, activityLabel?: string | null): string {
  const target = [
    planned.planned_duration_minutes ? `${planned.planned_duration_minutes}\u00a0min` : null,
    distanceLabel(planned.planned_distance_meters ?? null, activityLabel),
  ].filter(Boolean);
  return target.length > 0
    ? `C’était prévu : ${target.join(', ')}. Notez une durée ou une distance plus grande.`
    : 'Notez la durée ou la distance que vous avez faite.';
}

export function SessionPage() {
  const { user, session } = useAuth();
  const { sessionId } = useParams();
  // Remount on account, route or JWT/session change before old private form
  // data can render under the new auth context. Key contains no JWT.
  return (
    <AccountSessionPage
      key={`${user?.id ?? 'signed-out'}:${sessionId ?? 'missing'}:${authSessionInstanceKey(session)}`}
    />
  );
}

function AccountSessionPage() {
  const { user, session: authSession } = useAuth();
  const { sessionId } = useParams();
  const location = useLocation();
  const origin = originOf(location.state);
  const hasOrigin = Boolean((location.state as { from?: unknown } | null)?.from);
  // Geste déjà fait sur l'accueil : « C'est fait » ou « Adapter ». Consommé une seule fois.
  const intentRef = useRef(intentOf(location.state));
  const replacementRef = useRef(replacementOf(location.state));
  const [planBOpen, setPlanBOpen] = useState(false);
  const navigate = useNavigate();
  const [session, setSession] = useState<SessionRow | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [quickSubmit, setQuickSubmit] = useState(false);
  // « Fait comme prévu » enregistre en un geste ; le ressenti se propose juste après.
  const [oneTap, setOneTap] = useState(false);
  const [afterResult, setAfterResult] = useState<{ clientRequestId: string } | null>(null);
  const [measuresAdded, setMeasuresAdded] = useState(false);
  const [detail, setDetail] = useState<SessionDetail | null>(null);
  const [reasons, setReasons] = useState<Reason[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [draft, setDraft] = useState<SessionResultFormDraft | null>(null);
  const [draftStatus, setDraftStatus] = useState<
    'restored' | 'saving' | 'saved' | 'unavailable' | null
  >(null);
  const [draftConflict, setDraftConflict] = useState(false);
  const [localConflict, setLocalConflict] = useState(false);
  const [hasCompletedSessionDraft, setHasCompletedSessionDraft] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [queued, setQueued] = useState(false);
  const [queueStatus, setQueueStatus] = useState<OfflineMutationStatus | null>(null);
  const [busy, setBusy] = useState(false);
  // « Avec qui ? » : facultatif, enregistré tout de suite, indépendant du formulaire de résultat.
  const [companyChoice, setCompanyChoice] = useState<SessionCompany | null>(null);
  const [companyError, setCompanyError] = useState<string | null>(null);
  const [companySaving, setCompanySaving] = useState(false);
  async function chooseCompany(sessionId: string, company: SessionCompany) {
    if (companySaving) return;
    setCompanySaving(true);
    setCompanyError(null);
    setCompanyChoice(company);
    try {
      const result = await setMySessionCompany(supabase, sessionId, company);
      if (result.error) throw result.error;
    } catch (cause) {
      setCompanyChoice(null);
      setCompanyError(publicErrorMessage(cause, 'session'));
    } finally {
      setCompanySaving(false);
    }
  }
  // Vrai dès que la personne a touché une réponse : rien n'est jamais présélectionné.
  const [outcomesOpen, setOutcomesOpen] = useState(false);
  const [statusChosen, setStatusChosen] = useState(false);
  const [statusError, setStatusError] = useState(false);
  useEffect(() => {
    // Le message est rendu : le focus l'y amène, au-dessus des choix à faire.
    if (statusError) document.getElementById('result-status-error')?.focus();
  }, [statusError]);
  const [fallbackInput, setFallbackInput] = useState<RecordSessionResultInput | null>(null);

  const editedRef = useRef(false);
  const revisionRef = useRef(0);
  const loadVersionRef = useRef(0);
  const currentUserRef = useRef<string | null>(user?.id ?? null);
  const finishedRef = useRef(false);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const draftTokenRef = useRef<string | null>(null);
  const submitLockRef = useRef(false);
  const remoteDispatchRef = useRef(false);
  const authSessionRef = useRef(authSession);
  authSessionRef.current = authSession;
  const [receiptStatus, setReceiptStatus] = useState<string | null>(null);

  async function sameSession(owner: string, token: string) {
    if (currentUserRef.current !== owner || authSessionRef.current?.access_token !== token)
      return false;
    try {
      const current = await supabase.auth.getSession();
      return (
        currentUserRef.current === owner &&
        authSessionRef.current?.access_token === token &&
        !current.error &&
        current.data.session?.user.id === owner &&
        current.data.session.access_token === token
      );
    } catch {
      return false;
    }
  }

  async function persistBeforeSubmit(snapshot: SessionResultFormDraft, owner: string) {
    const revision = revisionRef.current;
    writeQueueRef.current = writeQueueRef.current
      .catch(() => {})
      .then(async () => {
        if (
          finishedRef.current ||
          currentUserRef.current !== owner ||
          revisionRef.current !== revision
        )
          return;
        await persistDraft(snapshot, owner);
      });
    await writeQueueRef.current;
    return (
      !finishedRef.current && currentUserRef.current === owner && revisionRef.current === revision
    );
  }

  function editDraft(patch: Partial<SessionResultFormDraft>) {
    if (
      submitLockRef.current ||
      remoteDispatchRef.current ||
      fallbackInput ||
      draft?.potentiallySent
    )
      return;
    revisionRef.current += 1;
    editedRef.current = true;
    setDraft((current) =>
      current
        ? {
            ...current,
            ...patch,
            // An edited uncertain attempt must never reuse its earlier idempotency
            // identifier with a different server payload.
            clientRequestId: current.clientRequestId,
          }
        : current,
    );
    setReceiptStatus(null);
  }

  // « Fait comme prévu » : le statut est choisi, puis le formulaire existant est envoyé.
  useEffect(() => {
    if (quickSubmit && draft?.status === 'completed_as_planned') {
      setQuickSubmit(false);
      formRef.current?.requestSubmit();
    }
  }, [quickSubmit, draft?.status]);

  // Le geste de l'accueil s'applique à une séance encore sans réponse, jamais par-dessus un
  // brouillon récupéré ou une tentative en cours. Il ne fait que choisir : rien n'est envoyé.
  useEffect(() => {
    if (loading || !session || !draft || !intentRef.current) return;
    const intent = intentRef.current;
    intentRef.current = null;
    navigate('.', { replace: true, state: { from: { to: origin.to, label: origin.label } } });
    if (
      session.origin !== 'planned' ||
      session.result_status ||
      queued ||
      fallbackInput ||
      localConflict
    )
      return;
    if (intent === 'planb') setPlanBOpen(true);
    else if (intent === 'replace') {
      // Demande explicite : les valeurs saisies s'ajoutent, même à un brouillon récupéré.
      if (replacementRef.current)
        editDraft(replacementPatch(replacementRef.current, session.activity_type_id));
      setStatusChosen(true);
    } else if (draftStatus === null) setStatusChosen(true);
  }, [
    loading,
    session,
    draft,
    queued,
    fallbackInput,
    localConflict,
    draftStatus,
    navigate,
    origin.to,
    origin.label,
  ]);

  async function persistDraft(snapshot: SessionResultFormDraft, userId: string) {
    const outcome = await saveDraftGuarded(
      {
        id: sessionResultFormDraftId(userId, snapshot.sessionId),
        userId,
        kind: 'session_result',
        entityId: snapshot.sessionId,
        payload: snapshot,
      },
      draftTokenRef.current,
    );
    if (outcome.status === 'saved') {
      draftTokenRef.current = outcome.revisionToken;
      return;
    }
    if (outcome.status === 'conflict') {
      setLocalConflict(true);
      throw new Error('local_draft_concurrent_change');
    }
    throw new Error('local_draft_privacy_changed');
  }

  async function loadSession(targetId: string, userId: string) {
    const version = ++loadVersionRef.current;
    const revisionAtStart = revisionRef.current;
    setLoading(true);
    setError(null);
    // A refresh must not present the previously cached server row as current.
    setSession(null);
    setDetail(null);
    try {
      const sessionResponse = await getSession(supabase, targetId);
      if (version !== loadVersionRef.current || currentUserRef.current !== userId) return;
      if (sessionResponse.error) {
        setError(publicErrorMessage(sessionResponse.error, 'session'));
        return;
      }
      const row = sessionResponse.data as SessionRow | null;
      if (
        !row ||
        row.id !== targetId ||
        row.user_id !== userId ||
        (row.origin !== 'planned' && row.origin !== 'spontaneous')
      ) {
        setError('Séance introuvable ou inaccessible.');
        setSession(null);
        return;
      }
      if (row.origin === 'spontaneous' && !row.result_status) {
        setError('Impossible de confirmer le résultat de cette activité spontanée.');
        setSession(null);
        return;
      }
      setSession(row);

      if (row.result_status) {
        const response = await getSessionDetail(supabase, targetId);
        if (version !== loadVersionRef.current || currentUserRef.current !== userId) return;
        if (response.error) {
          setError(publicErrorMessage(response.error, 'session'));
          return;
        }
        // An HTTP 200 with a missing/mismatched RPC row is NOT a verified
        // completed result and must not be rendered or treated as success.
        setDetail(requireCompletedSessionDetail(response.data, targetId, row.result_status));
        try {
          const existing = await getDraft(sessionResultFormDraftId(userId, targetId), userId);
          if (version === loadVersionRef.current && currentUserRef.current === userId) {
            draftTokenRef.current = existing?.revisionToken ?? null;
            setHasCompletedSessionDraft(existing?.kind === 'session_result');
          }
        } catch {
          // A server-confirmed result remains authoritative. Never expose
          // a local draft or raw IndexedDB failure as a server error.
        }
        return;
      }

      setDetail(null);
      const [reasonResponse, activityResponse] = await Promise.all([
        getReasonCatalog(supabase),
        getSystemAndOwnActivityTypes(supabase),
      ]);
      if (version !== loadVersionRef.current || currentUserRef.current !== userId) return;
      if (reasonResponse.error) setError(publicErrorMessage(reasonResponse.error, 'session'));
      else setReasons((reasonResponse.data ?? []) as Reason[]);
      if (activityResponse.error) setError(publicErrorMessage(activityResponse.error, 'session'));
      else setActivities((activityResponse.data ?? []) as Activity[]);

      try {
        await clearExpiredLocalData();
        // Protect against re-entry after a page reload: the server might not
        // yet show an offline result that is already queued on this device.
        const unsettled = await getUnsettledSessionResultStatus(userId, targetId);
        if (version !== loadVersionRef.current || currentUserRef.current !== userId) return;
        setQueueStatus(unsettled);
        setQueued(unsettled !== null);
        const local = await getDraft(sessionResultFormDraftId(userId, targetId), userId);
        const inspected = inspectLocalDraft(
          local,
          'session_result',
          readSessionResultFormDraft,
          (draft) => draft.sessionId === row.id,
        );
        if (version !== loadVersionRef.current || currentUserRef.current !== userId) return;
        if (revisionAtStart !== revisionRef.current) return;
        draftTokenRef.current = local?.revisionToken ?? null;
        setLocalConflict(inspected.status === 'unreadable');
        if (inspected.status === 'restored') {
          const recovered = inspected.draft;
          setDraft(recovered);
          setDraftConflict(recovered.expectedUpdatedAt !== row.updated_at);
          if (recovered.potentiallySent) {
            // A previous RPC may have committed before the browser closed.
            // Never clear the saved key or silently resubmit after re-entry.
            try {
              setFallbackInput(toSessionResultInput(recovered));
            } catch {
              setError(
                'Une tentative ancienne nécessite une vérification manuelle. Le brouillon reste protégé.',
              );
            }
          }
          setDraftStatus('restored');
        } else {
          // Show a safe placeholder but prevent replacing an unreadable
          // IndexedDB record: it might contain a previously sent request.
          setDraft(initialSessionResultFormDraft(row.id, row.updated_at));
          setDraftConflict(false);
          setDraftStatus(inspected.status === 'unreadable' ? 'unavailable' : null);
          if (inspected.status === 'unreadable') {
            setError(
              'Un brouillon local existe mais ne peut pas être vérifié. Il reste protégé ; exportez vos données locales avant toute réparation.',
            );
          }
        }
      } catch {
        if (version === loadVersionRef.current && currentUserRef.current === userId) {
          // Queue read and draft restore share this catch. Failure to inspect
          // either means an unsent or potentially dispatched result may exist.
          // Never permit a new result RPC until local state can be inspected.
          setDraft(initialSessionResultFormDraft(row.id, row.updated_at));
          setLocalConflict(true);
          setDraftStatus('unavailable');
          setError(
            'Impossible de vérifier les résultats conservés sur cet appareil. Aucune nouvelle tentative ne peut être envoyée depuis ce formulaire.',
          );
        }
      }
    } catch (cause) {
      if (version === loadVersionRef.current && currentUserRef.current === userId) {
        setError(publicErrorMessage(cause, 'session'));
      }
    } finally {
      if (version === loadVersionRef.current && currentUserRef.current === userId) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    const userId = user?.id;
    currentUserRef.current = userId ?? null;
    finishedRef.current = false;
    editedRef.current = false;
    revisionRef.current += 1;
    setDraft(null);
    setDraftConflict(false);
    setLocalConflict(false);
    draftTokenRef.current = null;
    setDraftStatus(null);
    setHasCompletedSessionDraft(false);
    setQueued(false);
    setQueueStatus(null);
    setFallbackInput(null);
    setReceiptStatus(null);
    setOneTap(false);
    setAfterResult(null);
    setMeasuresAdded(false);
    setSession(null);
    setDetail(null);
    setLoading(true);
    if (sessionId && userId) void loadSession(sessionId, userId);
    else setLoading(false);
    return () => {
      loadVersionRef.current += 1;
      if (currentUserRef.current === userId) currentUserRef.current = null;
    };
  }, [sessionId, user?.id]);

  useEffect(() => {
    if (
      !draft ||
      !user?.id ||
      !editedRef.current ||
      finishedRef.current ||
      draftConflict ||
      localConflict ||
      queued ||
      session?.result_status ||
      remoteDispatchRef.current ||
      draft.potentiallySent ||
      fallbackInput
    )
      return;
    const userId = user.id;
    const version = revisionRef.current;
    let active = true;
    setDraftStatus('saving');
    const timer = setTimeout(() => {
      writeQueueRef.current = writeQueueRef.current
        .catch(() => {})
        .then(async () => {
          if (
            finishedRef.current ||
            currentUserRef.current !== userId ||
            revisionRef.current !== version ||
            remoteDispatchRef.current
          )
            return;
          await persistDraft(draft, userId);
        });
      void writeQueueRef.current.then(
        () => {
          if (active && !finishedRef.current && version === revisionRef.current)
            setDraftStatus('saved');
        },
        () => {
          if (active && !finishedRef.current && version === revisionRef.current)
            setDraftStatus('unavailable');
        },
      );
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [draft, user?.id, draftConflict, localConflict, queued, session?.result_status]);

  async function saveDraftNow() {
    if (
      !draft ||
      !user?.id ||
      busy ||
      finishedRef.current ||
      queued ||
      localConflict ||
      fallbackInput ||
      draft.potentiallySent ||
      submitLockRef.current
    )
      return;
    const userId = user.id;
    const version = revisionRef.current;
    setDraftStatus('saving');
    writeQueueRef.current = writeQueueRef.current
      .catch(() => {})
      .then(async () => {
        if (
          finishedRef.current ||
          currentUserRef.current !== userId ||
          version !== revisionRef.current
        )
          return;
        await persistDraft(draft, userId);
      });
    try {
      await writeQueueRef.current;
      if (currentUserRef.current === userId && version === revisionRef.current)
        setDraftStatus('saved');
    } catch {
      if (currentUserRef.current === userId && version === revisionRef.current)
        setDraftStatus('unavailable');
    }
  }

  async function finishDraft(userId: string, targetId: string): Promise<boolean> {
    finishedRef.current = true;
    revisionRef.current += 1;
    await writeQueueRef.current.catch(() => {});
    try {
      const result = await removeDraftGuarded(
        sessionResultFormDraftId(userId, targetId),
        userId,
        draftTokenRef.current,
      );
      if (result === 'conflict') {
        setLocalConflict(true);
        setDraftStatus('unavailable');
        return false;
      }
      if (result !== 'deleted') throw new Error('local_draft_privacy_changed');
      draftTokenRef.current = null;
      setDraftStatus(null);
      return true;
    } catch {
      setLocalConflict(true);
      setDraftStatus('unavailable');
      return false;
    }
  }

  async function discardDraft() {
    if (
      !user ||
      !session ||
      busy ||
      localConflict ||
      submitLockRef.current ||
      (!session.result_status && (fallbackInput || draft?.potentiallySent)) ||
      !window.confirm(
        'Effacer le brouillon de ce résultat sur cet appareil ? ' +
          'La séance enregistrée sur le serveur et les opérations de synchronisation ne seront pas supprimées.',
      )
    )
      return;
    const userId = user.id;
    setBusy(true);
    finishedRef.current = true;
    revisionRef.current += 1;
    try {
      await writeQueueRef.current.catch(() => {});
      if (currentUserRef.current !== userId) return;
      const removed = await removeDraftGuarded(
        sessionResultFormDraftId(userId, session.id),
        userId,
        draftTokenRef.current,
      );
      if (removed === 'conflict') {
        setLocalConflict(true);
        setError('Le brouillon a changé dans un autre onglet. Il n’a pas été effacé.');
        return;
      }
      if (removed !== 'deleted') throw new Error('local_draft_privacy_changed');
      draftTokenRef.current = null;
      setDraft(initialSessionResultFormDraft(session.id, session.updated_at));
      setStatusChosen(false);
      setOutcomesOpen(false);
      setDraftConflict(false);
      setHasCompletedSessionDraft(false);
      setDraftStatus(null);
      setFallbackInput(null);
      setError(null);
      editedRef.current = false;
    } catch {
      setError('Le brouillon n’a pas pu être supprimé. Il reste sur cet appareil.');
      setDraftStatus('unavailable');
    } finally {
      finishedRef.current = false;
      setBusy(false);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Séance prévue : « comme prévu » n'est jamais une réponse par défaut. Sans choix explicite
    // (bouton « Fait comme prévu » ou autre issue), rien n'est envoyé : cela fausserait l'étude.
    if (
      session &&
      draft &&
      session.origin === 'planned' &&
      !session.result_status &&
      draft.status === 'completed_as_planned' &&
      !statusChosen
    ) {
      setStatusError(true);
      return;
    }
    if (
      !session ||
      !draft ||
      busy ||
      queued ||
      saved ||
      fallbackInput ||
      draft.potentiallySent ||
      draftConflict ||
      localConflict ||
      submitLockRef.current
    )
      return;
    if (draft.status === 'moved') {
      navigate(`/seances/${session.id}/modifier?move=1`);
      return;
    }

    const input = toSessionResultInput(draft);
    if (draft.primaryReason && draft.secondaryReasons.includes(Number(draft.primaryReason))) {
      setError('Une raison ne peut pas être principale et secondaire en même temps.');
      return;
    }
    if (
      draft.primaryReason &&
      reasons.length > 0 &&
      !reasons.some((reason) => String(reason.id) === draft.primaryReason)
    ) {
      setError('La raison principale de ce brouillon n’est plus disponible.');
      return;
    }
    if (
      reasons.length > 0 &&
      draft.secondaryReasons.some((id) => !reasons.some((reason) => reason.id === id))
    ) {
      setError('Une raison secondaire de ce brouillon n’est plus disponible.');
      return;
    }
    if (
      draft.status === 'completed_adapted' &&
      draft.changedActivity &&
      draft.actualActivityTypeId &&
      activities.length > 0 &&
      !activities.some((activity) => activity.id === draft.actualActivityTypeId)
    ) {
      setError(
        'L’activité réellement pratiquée n’est plus disponible. Choisissez une autre activité.',
      );
      return;
    }
    if (draft.status === 'completed_plus' && !didMoreThanPlanned(input, session)) {
      setError(
        moreThanPlannedHint(
          session,
          activities.find((a) => a.id === session.activity_type_id)?.label,
        ),
      );
      return;
    }
    if (!recordSessionResultSchema.safeParse(input).success) {
      setError(
        'Certaines réponses sont incohérentes ou incomplètes. Vérifiez les raisons, les adaptations et les mesures avant de continuer.',
      );
      return;
    }

    const owner = user?.id;
    const token = authSession?.access_token;
    if (!owner || !token) {
      setError('Connexion requise pour conserver ce résultat.');
      return;
    }
    submitLockRef.current = true;
    remoteDispatchRef.current = true;
    let markedForDispatch = false;
    setBusy(true);
    setError(null);
    setReceiptStatus(null);
    try {
      if (!(await sameSession(owner, token))) return;
      // Flush the user's most recent fields and idempotency key to IndexedDB
      // before either queueing offline or attempting a live RPC.
      if (!(await persistBeforeSubmit(draft, owner))) return;
      if (
        !(await isDraftRevisionCurrent(
          sessionResultFormDraftId(owner, session.id),
          owner,
          draftTokenRef.current,
        ))
      ) {
        setLocalConflict(true);
        setError(
          'Ce résultat a été modifié dans un autre onglet. Aucun nouvel envoi n’a été lancé.',
        );
        return;
      }
      if (!(await sameSession(owner, token))) return;

      if (!navigator.onLine) {
        await queueOfflineMutation(
          supabase,
          { ownerId: owner, accessToken: token },
          { kind: 'record_session_result', payload: input },
        );
        if (!(await sameSession(owner, token))) return;
        if (!(await finishDraft(owner, session.id))) {
          setError(
            'Le résultat a été conservé ou accepté, mais son brouillon local reste incertain. Aucun nouveau résultat ne peut être envoyé.',
          );
          return;
        }
        if (oneTap) setAfterResult({ clientRequestId: input.clientRequestId });
        setQueueStatus('pending');
        setQueued(true);
        setSaved(false);
        return;
      }

      // Durable write-ahead barrier. After this succeeds, even a browser
      // crash cannot make the original request look safely unsent on F5.
      const guarded = { ...draft, potentiallySent: true };
      if (!(await persistBeforeSubmit(guarded, owner))) return;
      markedForDispatch = true;
      setDraft(guarded);
      setFallbackInput(input);
      // Another tab may change the same draft between the write-ahead
      // marker and the network dispatch; do not write with a stale form.
      if (
        !(await isDraftRevisionCurrent(
          sessionResultFormDraftId(owner, session.id),
          owner,
          draftTokenRef.current,
        ))
      ) {
        setLocalConflict(true);
        setError(
          'Ce brouillon a changé dans un autre onglet. La tentative reste protégée ; aucun envoi n’a été lancé.',
        );
        return;
      }
      if (!(await sameSession(owner, token))) return;

      const result = await recordSessionResult(supabase, input);
      if (!(await sameSession(owner, token))) return;

      if (result.error) {
        if (!isUncertainNetworkFailure(result.error)) {
          // The server explicitly rejected the write. Only a successful
          // guarded local revision clears the durable in-flight marker.
          if (!(await persistBeforeSubmit(draft, owner))) {
            setError(
              'Impossible de libérer le verrou local. Vérifiez le résultat sur le serveur avant de recommencer.',
            );
            return;
          }
          setDraft(draft);
          setFallbackInput(null);
          if (result.error.code === '40001') setDraftConflict(true);
        }
        setError(
          result.error.code === '40001'
            ? 'Cette séance a changé sur le serveur. Votre brouillon est conservé ; vérifiez les détails avant une nouvelle saisie.'
            : publicErrorMessage(result.error, 'session'),
        );
        return;
      }

      // A successful HTTP response alone is insufficient. Confirm the
      // original account, resource, result status and clientRequestId.
      if (
        !isConfirmedOfflineReplay(
          { kind: 'record_session_result', payload: input },
          result.data,
          owner,
        )
      ) {
        setError(
          'Le serveur n’a pas confirmé ce résultat. Conservez la tentative initiale sur cet appareil ou vérifiez son reçu sans nouvel envoi.',
        );
        return;
      }

      if (!(await finishDraft(owner, session.id))) {
        setError(
          'Le résultat a été conservé ou accepté, mais son brouillon local reste incertain. Aucun nouveau résultat ne peut être envoyé.',
        );
        return;
      }
      if (!(await sameSession(owner, token))) return;
      setFallbackInput(null);
      setQueued(false);
      setQueueStatus(null);
      setSaved(true);
      if (oneTap) setAfterResult({ clientRequestId: input.clientRequestId });
      await loadSession(session.id, owner);
    } catch (cause) {
      if (currentUserRef.current === owner) {
        // Another tab may have queued the same session result with a
        // different UUID between our preflight and the atomic Dexie insert.
        // Do not offer a new send until that local intent is inspected.
        if (isOfflineMutationIdentityCollision(cause)) {
          setLocalConflict(true);
          setError(
            'Un résultat de cette séance existe déjà dans les saisies locales ou a changé dans un autre onglet. Aucun nouvel envoi n’a été lancé. Vérifiez la synchronisation.',
          );
        } else {
          // A failure before the durable marker never dispatched a live RPC;
          // a failure after it may have accepted the write.
          if (markedForDispatch) setFallbackInput(input);
          setError(publicErrorMessage(cause, 'session'));
        }
      }
    } finally {
      remoteDispatchRef.current = false;
      submitLockRef.current = false;
      if (currentUserRef.current === owner) setBusy(false);
    }
  }

  async function addMeasures(measures: SessionMeasures): Promise<string | null> {
    const owner = user?.id;
    const token = authSession?.access_token;
    if (!session || !afterResult || !owner || !token) return 'Connexion requise.';
    const targetId = session.id;
    try {
      if (!(await sameSession(owner, token))) return 'Connexion requise.';
      // D'abord la file de l'appareil : un résultat pas encore parti se complète sur place.
      const local = await addMeasuresToQueuedResult(
        supabase,
        { ownerId: owner, accessToken: token },
        { sessionId: targetId, clientRequestId: afterResult.clientRequestId },
        measures,
      );
      if (local === 'unavailable') {
        // Rejouable sans risque : le serveur ne remplit que les champs vides.
        const result = await addMySessionMeasures(supabase, targetId, measures);
        if (!(await sameSession(owner, token))) return 'Connexion requise.';
        if (result.error)
          return (result.error.message ?? '').includes('measures_window_closed')
            ? 'Le délai d’une heure pour compléter cette séance est passé. La séance reste enregistrée.'
            : 'Ces réponses n’ont pas pu être ajoutées. La séance, elle, est bien enregistrée. Vous pouvez réessayer.';
      }
      setAfterResult(null);
      setMeasuresAdded(true);
      if (local === 'unavailable') await loadSession(targetId, owner);
      return null;
    } catch {
      return 'Ces réponses n’ont pas pu être ajoutées. La séance, elle, est bien enregistrée. Vous pouvez réessayer.';
    }
  }

  async function verifyOriginalResultReceipt() {
    const original = fallbackInput;
    const owner = user?.id;
    const token = authSession?.access_token;
    if (!original || !session || !owner || !token || busy || submitLockRef.current || localConflict)
      return;
    submitLockRef.current = true;
    setBusy(true);
    setReceiptStatus(null);
    try {
      if (!(await sameSession(owner, token))) return;
      const result = await getSession(supabase, original.sessionId);
      if (!(await sameSession(owner, token))) return;
      if (result.error) {
        setReceiptStatus('Vérification du résultat indisponible. La tentative reste protégée.');
        return;
      }
      const receipt = confirmedOwnSessionResultReceipt(
        result.data,
        owner,
        original.sessionId,
        original.clientRequestId,
        original.resultStatus,
      );
      if (!receipt) {
        setReceiptStatus(
          'Cette lecture ne confirme pas encore la tentative initiale. Cela ne prouve pas un échec : aucun nouvel envoi n’a été effectué.',
        );
        return;
      }
      if (!(await finishDraft(owner, original.sessionId))) {
        setReceiptStatus(
          'Résultat retrouvé sur le serveur, mais impossible de nettoyer le brouillon local : il reste protégé.',
        );
        return;
      }
      if (!(await sameSession(owner, token))) return;
      setFallbackInput(null);
      setSaved(true);
      setReceiptStatus('Résultat d’origine retrouvé et confirmé sur le serveur.');
      await loadSession(receipt.id, owner);
    } catch {
      if (currentUserRef.current === owner) {
        setReceiptStatus('Vérification impossible pour le moment. La tentative reste protégée.');
      }
    } finally {
      submitLockRef.current = false;
      if (currentUserRef.current === owner) setBusy(false);
    }
  }

  async function saveFailedAttemptLocally() {
    if (
      !fallbackInput ||
      !user ||
      busy ||
      queued ||
      !session ||
      localConflict ||
      submitLockRef.current ||
      !authSession
    )
      return;
    const owner = user.id;
    const token = authSession.access_token;
    submitLockRef.current = true;
    setBusy(true);
    setError(null);
    try {
      if (!(await sameSession(owner, token))) return;
      if (
        !(await isDraftRevisionCurrent(
          sessionResultFormDraftId(user.id, session.id),
          user.id,
          draftTokenRef.current,
        ))
      ) {
        setLocalConflict(true);
        setError(
          'Un autre onglet a enregistré un résultat plus récent. La tentative n’a pas été mise en file.',
        );
        return;
      }
      if (!(await sameSession(owner, token))) return;
      await saveUncertainSubmissionLocally(
        supabase,
        owner,
        {
          kind: 'record_session_result',
          payload: fallbackInput,
        },
        token,
      );
      if (!(await sameSession(owner, token))) return;
      if (!(await finishDraft(owner, session.id))) {
        setError(
          'Le résultat a été conservé ou accepté, mais son brouillon local reste incertain. Aucun nouveau résultat ne peut être envoyé.',
        );
        return;
      }
      setFallbackInput(null);
      setQueueStatus('failed');
      setQueued(true);
      setSaved(false);
    } catch (cause) {
      setError(publicErrorMessage(cause, 'session'));
    } finally {
      submitLockRef.current = false;
      if (currentUserRef.current === owner) setBusy(false);
    }
  }

  if (loading) return <LoadingState label="Chargement de la séance et du brouillon local…" />;
  if (error && !session) return <p role="alert">{error}</p>;
  if (!session) return <p role="alert">Séance introuvable.</p>;
  if (session.result_status && !detail)
    return (
      <section>
        <h1>Résultat de séance</h1>
        <p role="alert">
          {error ?? 'Le résultat est enregistré, mais son détail n’a pas pu être rechargé.'}
        </p>
        <button
          type="button"
          disabled={busy || !user}
          onClick={() => {
            if (user) void loadSession(session.id, user.id);
          }}
        >
          Réessayer le chargement du résultat
        </button>
      </section>
    );

  if (session.result_status && detail) {
    const plannedDistance = distanceLabel(
      detail.planned_distance_meters,
      detail.planned_activity_label,
    );
    const actualDistance = distanceLabel(
      detail.actual_distance_meters,
      detail.actual_activity_label ?? detail.planned_activity_label,
    );
    const planned = detail.origin === 'planned';
    return (
      <section className="ak-page ak-result" aria-labelledby="session-detail-title">
        <header className="ak-head">
          <Link className="ak-back" to={origin.to}>
            <ChevronLeftIcon size={18} />
            {hasOrigin ? origin.label : 'Historique'}
          </Link>
          <h1 id="session-detail-title" className="h1 ak-detail-title">
            <StatusMark
              state={
                detail.result_status === 'cancelled'
                  ? 'cancelled'
                  : detail.result_status === 'rest_decision'
                    ? 'rest'
                    : detail.result_status === 'completed_adapted'
                      ? 'adapted'
                      : 'done'
              }
            />
            {detail.activity_label}
          </h1>
          <p className="lead">
            {formatDayLabel(detail.display_date)} · {resultLabels[detail.result_status]}
          </p>
        </header>
        {afterResult &&
        isDoneResult(detail.result_status) &&
        (detail.feeling_score === null ||
          detail.actual_duration_minutes === null ||
          detail.actual_distance_meters === null) ? (
          <MeasuresAfterResult
            activityLabel={detail.activity_label}
            missing={{
              feeling: detail.feeling_score === null,
              duration: detail.actual_duration_minutes === null,
              distance: detail.actual_distance_meters === null,
            }}
            onSave={addMeasures}
            onSkip={() => setAfterResult(null)}
          />
        ) : null}
        {measuresAdded ? <p role="status">Vos réponses sont ajoutées à la séance.</p> : null}
        {saved && session.origin === 'planned' && detail.result_status === 'completed_plus' ? (
          <KeepMore
            done={{
              activityTypeId: session.activity_type_id,
              plannedDate: detail.planned_date,
              plannedMinutes: detail.planned_duration_minutes,
              plannedMeters: detail.planned_distance_meters,
              actualMinutes: detail.actual_duration_minutes,
              actualMeters: detail.actual_distance_meters,
            }}
          />
        ) : null}
        {error ? <p role="alert">{error}</p> : null}
        {hasCompletedSessionDraft ? (
          <div>
            <p className="prose">
              Une ancienne saisie locale existe encore sur cet appareil, alors que le résultat
              serveur est déjà renseigné.{' '}
              <Link to="/parametres/donnees">Exporter mes données locales</Link> avant de la retirer
              si vous souhaitez la conserver.
            </p>
            <button type="button" disabled={busy} onClick={() => void discardDraft()}>
              Effacer uniquement l’ancien brouillon local
            </button>
          </div>
        ) : null}
        {isDoneResult(detail.result_status) ? (
          <section className="ak-block" aria-labelledby="actual-title">
            <h2 id="actual-title" className="h3">
              Après la séance
            </h2>
            <dl className="ak-facts">
              <div>
                <dt>
                  Activité
                  {planned &&
                  detail.actual_activity_label &&
                  detail.actual_activity_label !== detail.planned_activity_label ? (
                    <small>Prévue : {detail.planned_activity_label}</small>
                  ) : null}
                </dt>
                <dd>{detail.actual_activity_label ?? detail.planned_activity_label}</dd>
              </div>
              <div>
                <dt>
                  Durée
                  {planned && detail.planned_duration_minutes !== null ? (
                    <small>Prévue : {detail.planned_duration_minutes} min</small>
                  ) : null}
                </dt>
                <dd>
                  {detail.actual_duration_minutes !== null
                    ? `${detail.actual_duration_minutes} min`
                    : 'Non renseignée'}
                </dd>
              </div>
              <div>
                <dt>
                  Distance
                  {planned && plannedDistance ? <small>Prévue : {plannedDistance}</small> : null}
                </dt>
                <dd>{actualDistance ?? 'Non renseignée'}</dd>
              </div>
              <div>
                <dt>Ressenti</dt>
                <dd>{detail.feeling_score !== null ? detail.feeling_score : 'Non renseigné'}</dd>
              </div>
            </dl>
            <SessionLabels sessionId={session.id} />
          </section>
        ) : null}
        {detail.primary_reason_label ||
        detail.secondary_reason_labels.length > 0 ||
        detail.reason_free_text ? (
          <section className="ak-block" aria-labelledby="reasons-title">
            <h2 id="reasons-title" className="h3">
              Raisons renseignées
            </h2>
            {detail.primary_reason_label ? <p>Principale : {detail.primary_reason_label}</p> : null}
            {detail.secondary_reason_labels.length > 0 ? (
              <p>Secondaires : {detail.secondary_reason_labels.join(', ')}</p>
            ) : null}
            {detail.reason_free_text ? <p>Précision : {detail.reason_free_text}</p> : null}
          </section>
        ) : null}

        {detail.adaptation_labels.length > 0 ? (
          <section className="ak-block" aria-labelledby="adaptations-title">
            <h2 id="adaptations-title" className="h3">
              Adaptations renseignées
            </h2>
            <p>{detail.adaptation_labels.join(', ')}</p>
            {detail.adaptation_other_text ? (
              <p>Précision : {detail.adaptation_other_text}</p>
            ) : null}
          </section>
        ) : null}

        {isDoneResult(detail.result_status) ? (
          <>
            <CompanyPills
              label="Avec qui avez-vous fait cette séance ?"
              value={companyChoice ?? detail.company}
              disabled={companySaving}
              onChoose={(company) => void chooseCompany(detail.session_id, company)}
            />
            {companyError ? <p role="alert">{companyError}</p> : null}
            <SessionAudience sessionId={session.id} />
          </>
        ) : null}
        {planned ? (
          <p className="ak-fine">
            Prévue :{' '}
            {detail.planned_date
              ? formatPlanned(detail.planned_date, detail.planned_time)
              : detail.planned_week_start
                ? formatPlannedWeek(detail.planned_week_start)
                : 'sans date précise'}
            {!isDoneResult(detail.result_status) && detail.planned_duration_minutes !== null
              ? `, ${detail.planned_duration_minutes}\u00a0min`
              : ''}
            {!isDoneResult(detail.result_status) && plannedDistance ? `, ${plannedDistance}` : ''}.
            {detail.was_moved ? ' Déplacée ou replanifiée avant son résultat.' : ''}
            {detail.intention_note ? ` Intention : ${detail.intention_note}` : ''}
          </p>
        ) : (
          <p className="ak-fine">Activité spontanée, non planifiée auparavant.</p>
        )}
      </section>
    );
  }

  const quickShown = session.origin === 'planned' && !session.result_status && !queued && !saved;
  const locked = busy || queued || Boolean(fallbackInput) || Boolean(draft?.potentiallySent);
  // Une réponse est choisie : un geste explicite, ou un brouillon qui en porte une autre.
  const chosen = statusChosen || (draft !== null && draft.status !== 'completed_as_planned');
  // Le reste n'apparaît qu'une fois la réponse donnée, ou si des repères sont déjà saisis.
  const answered = chosen || !quickShown;
  // En un geste, le formulaire ne se déplie pas pendant l'envoi : la suite arrive juste après.
  const oneTapSettling = oneTap && (busy || quickSubmit || queued);
  const detailsShown =
    answered ||
    (draft !== null &&
      (draft.actualDuration !== '' ||
        draft.actualDistance !== '' ||
        draft.feeling !== '' ||
        draft.dayConditions.length > 0));
  const allOutcomes = !answered || outcomesOpen;
  const withReasons = draft?.status === 'completed_adapted' || draft?.status === 'cancelled';
  const planBAvailable = quickShown && !busy && !fallbackInput && !draft?.potentiallySent;
  const planBFocused = planBAvailable && planBOpen;
  const activityLabel = activities.find((a) => a.id === session.activity_type_id)?.label;
  return (
    <section className="ak-page ak-session" aria-labelledby="session-result-title">
      <header className="ak-head">
        {hasOrigin ? (
          <Link className="ak-back" to={origin.to}>
            <ChevronLeftIcon size={18} />
            {origin.label}
          </Link>
        ) : null}
        <h1 id="session-result-title" className="h1">
          Comment s’est passée votre séance ?
        </h1>
        <p className="lead">
          {activityLabel ? <strong>{activityLabel}</strong> : null}
          {activityLabel ? ' · ' : ''}
          {formatPlanned(session.planned_date, session.planned_time)}
          {session.planned_duration_minutes
            ? ` · ${session.planned_duration_minutes}\u00a0min`
            : ''}
        </p>
      </header>
      {quickShown && !planBFocused && !chosen ? (
        <button
          type="button"
          className="btn big ak-done"
          disabled={busy || !draft || Boolean(fallbackInput) || Boolean(draft.potentiallySent)}
          onClick={() => {
            if (!draft) return;
            setStatusChosen(true);
            setStatusError(false);
            setOneTap(true);
            editDraft({ status: 'completed_as_planned' });
            setQuickSubmit(true);
          }}
        >
          <CheckIcon />
          Fait comme prévu
        </button>
      ) : null}
      {/* Même garde que le formulaire : pas de Plan B pendant un envoi en cours ou incertain,
          sinon il écraserait un résultat peut-être déjà accepté. */}
      {planBAvailable && (planBOpen || allOutcomes) ? (
        <HomePlanBCard
          session={{ id: session.id, plan_b_description: session.plan_b_description ?? null }}
          expanded={planBOpen}
          onExpandedChange={setPlanBOpen}
          onUpdated={() => {
            if (user) void loadSession(session.id, user.id);
          }}
        />
      ) : null}

      {draftStatus === 'restored' ? (
        <p role="status">Brouillon de résultat récupéré sur cet appareil.</p>
      ) : null}
      {draftStatus === 'unavailable' ? (
        <p role="status">
          La sauvegarde du brouillon local est indisponible. Évitez de quitter cette page avant de
          l’enregistrer.
        </p>
      ) : null}

      {localConflict ? (
        <div>
          <p role="alert">
            Le brouillon de ce résultat a changé dans un autre onglet. Sa version récente est
            protégée. Aucune suppression ou nouvelle soumission ne sera lancée depuis cet onglet.
          </p>
          <p>
            Conservez les réponses visibles si nécessaire avant de charger la version enregistrée
            sur l’appareil.
          </p>
          <button
            type="button"
            disabled={busy || !user}
            onClick={() => {
              if (
                user &&
                window.confirm(
                  'Recharger le brouillon local ? Les modifications non enregistrées de cet onglet seront abandonnées.',
                )
              ) {
                editedRef.current = false;
                revisionRef.current += 1;
                void loadSession(session.id, user.id);
              }
            }}
          >
            Recharger le brouillon de cet appareil
          </button>
        </div>
      ) : null}
      {draftConflict ? (
        <div>
          <p role="alert">
            Cette séance a été modifiée sur le serveur depuis la création du brouillon. Les réponses
            locales sont conservées. Elles ne seront pas envoyées avec une version dépassée.
          </p>
          <p className="prose">
            Vous pouvez télécharger une copie des saisies locales dans{' '}
            <Link to="/parametres/donnees">Mes données</Link> avant de reprendre le formulaire.
          </p>
          <button type="button" disabled={busy} onClick={() => void discardDraft()}>
            Abandonner ce brouillon et reprendre la version serveur
          </button>
        </div>
      ) : null}

      {queued && afterResult && draft ? (
        <MeasuresAfterResult
          activityLabel={activities.find((a) => a.id === session.activity_type_id)?.label ?? null}
          missing={{
            feeling: draft.feeling === '',
            duration: draft.actualDuration === '',
            distance: draft.actualDistance === '',
          }}
          onSave={addMeasures}
          onSkip={() => setAfterResult(null)}
        />
      ) : null}
      {measuresAdded ? <p role="status">Vos réponses sont ajoutées à la séance.</p> : null}
      {queued ? (
        <div>
          <p role="status">
            {queueStatus === 'conflict' || queueStatus === 'failed'
              ? 'Un résultat existe déjà sur cet appareil, mais sa synchronisation demande votre attention. Aucun nouvel envoi ne sera créé depuis ce formulaire.'
              : 'Enregistré sur cet appareil — synchronisation en attente. Le formulaire reste bloqué pour éviter un doublon.'}
          </p>
          <p className="prose">
            Consultez le suivi de synchronisation et{' '}
            <Link to="/parametres/donnees">exportez vos saisies locales</Link> si nécessaire.
          </p>
          <button
            type="button"
            disabled={busy || !user}
            onClick={() => {
              if (user) void loadSession(session.id, user.id);
            }}
          >
            Actualiser l’état de cette séance
          </button>
        </div>
      ) : null}
      {fallbackInput ? (
        <div>
          <p role="status">
            Cette tentative a peut-être déjà été enregistrée sur le serveur. Elle est bloquée avec
            son identifiant d’origine : aucun second envoi automatique.
          </p>
          {receiptStatus ? <p role="status">{receiptStatus}</p> : null}
          <button
            type="button"
            disabled={busy || localConflict}
            onClick={() => void verifyOriginalResultReceipt()}
          >
            Vérifier le résultat sur le serveur, sans nouvel envoi
          </button>{' '}
          <button
            type="button"
            disabled={busy || localConflict}
            onClick={() => void saveFailedAttemptLocally()}
          >
            Conserver cette tentative sur cet appareil
          </button>
        </div>
      ) : null}
      {saved ? (
        <div>
          <p role="status">
            Résultat confirmé par le serveur. Le rechargement de la séance est encore nécessaire
            avant toute nouvelle modification.
          </p>
          <button
            type="button"
            disabled={busy || !user}
            onClick={() => {
              if (user) void loadSession(session.id, user.id);
            }}
          >
            Recharger le résultat enregistré
          </button>
        </div>
      ) : null}
      {error ? <p role="alert">{error}</p> : null}

      {oneTapSettling && busy ? <LoadingState label="Enregistrement de la séance…" /> : null}
      {draft && !planBFocused && !(oneTap && queued) ? (
        <form
          ref={formRef}
          className="ak-form"
          onSubmit={onSubmit}
          aria-busy={busy}
          hidden={oneTapSettling}
        >
          <fieldset className="ak-outcomes" disabled={locked}>
            <legend>{quickShown && !chosen ? 'Ou bien' : 'Votre réponse'}</legend>
            {statusError ? (
              <p role="alert" id="result-status-error" tabIndex={-1}>
                Choisissez comment s’est passée la séance : « Fait comme prévu » ci-dessus, ou une
                autre issue ci-dessous.
              </p>
            ) : null}
            {OUTCOMES.filter(({ value }) =>
              allOutcomes
                ? // Avant toute réponse, « Fait comme prévu » est le bouton du haut.
                  answered || value !== 'completed_as_planned'
                : value === draft.status,
            ).map(({ value, label, hint, mark }) => (
              <label key={value} className="ak-choice">
                <input
                  type="radio"
                  name="status"
                  value={value}
                  checked={draft.status === value && answered}
                  onChange={(event) => {
                    setStatusChosen(true);
                    setStatusError(false);
                    setOneTap(false);
                    // Au doigt ou à la souris, la liste se replie sur la réponse. Au clavier,
                    // les flèches parcourent les réponses : elle reste ouverte.
                    const { nativeEvent } = event;
                    setOutcomesOpen(!(nativeEvent instanceof MouseEvent && nativeEvent.detail > 0));
                    editDraft({ status: value });
                  }}
                  onClick={(event) => {
                    if (event.detail > 0) setOutcomesOpen(false);
                  }}
                />
                <StatusMark state={mark} />
                <span>
                  <strong>{label}</strong>
                  <small>{hint}</small>
                </span>
              </label>
            ))}
            {allOutcomes ? null : (
              <button type="button" className="link" onClick={() => setOutcomesOpen(true)}>
                Changer de réponse
              </button>
            )}
          </fieldset>
          {draft.status === 'completed_adapted' ? (
            <fieldset className="ak-chips" disabled={locked}>
              <legend>Qu’avez-vous adapté ?</legend>
              {(
                [
                  ['changedDuration', 'Durée'],
                  ['changedDistance', 'Distance'],
                  ['changedActivity', 'Activité'],
                  ['changedTiming', 'Moment'],
                  ['changedPerceivedIntensity', 'Intensité ressentie'],
                  ['changedOther', 'Autre'],
                ] as const
              ).map(([key, label]) => (
                <label key={key}>
                  <input
                    type="checkbox"
                    checked={draft[key]}
                    onChange={(event) => editDraft({ ...draft, [key]: event.target.checked })}
                  />{' '}
                  {label}{' '}
                </label>
              ))}
              {draft.changedActivity ? (
                <p>
                  <label>
                    Activité réellement pratiquée{' '}
                    <select
                      value={draft.actualActivityTypeId}
                      onChange={(event) => editDraft({ actualActivityTypeId: event.target.value })}
                    >
                      <option value="">Non précisée</option>
                      {draft.actualActivityTypeId &&
                      !activities.some((a) => a.id === draft.actualActivityTypeId) ? (
                        <option value={draft.actualActivityTypeId}>
                          Activité devenue indisponible
                        </option>
                      ) : null}
                      {activities.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </p>
              ) : null}
              <p>
                <label>
                  Précision facultative{' '}
                  <input
                    maxLength={280}
                    value={draft.adaptationOtherText}
                    onChange={(event) => editDraft({ adaptationOtherText: event.target.value })}
                  />
                </label>
              </p>
            </fieldset>
          ) : null}
          {/* Avant toute réponse, rien à remplir : après « Fait comme prévu », les repères sont proposés. */}
          {detailsShown && draft.status !== 'moved' && isDoneResult(draft.status) ? (
            <>
              {draft.status === 'completed_plus' ? (
                <div>
                  <h2 className="h3">Qu’avez-vous fait ?</h2>
                  <p className="ak-fine">
                    {moreThanPlannedHint(
                      session,
                      activities.find((a) => a.id === session.activity_type_id)?.label,
                    )}
                  </p>
                </div>
              ) : (
                <h2 className="h3">Quelques repères, si vous voulez</h2>
              )}
              <div className="ak-pair">
                <label>
                  Durée réelle (min)
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={10080}
                    value={draft.actualDuration}
                    disabled={locked}
                    onChange={(event) => editDraft({ actualDuration: event.target.value })}
                  />
                </label>
                <DistanceField
                  label="Distance réelle"
                  activityLabel={
                    activities.find(
                      (a) =>
                        a.id ===
                        ((draft.changedActivity && draft.actualActivityTypeId) ||
                          session.activity_type_id),
                    )?.label
                  }
                  id="actual-distance"
                  value={draft.actualDistance}
                  disabled={locked}
                  onChange={(actualDistance) => editDraft({ actualDistance })}
                />
              </div>
              <fieldset className="ak-feeling" disabled={locked}>
                <legend>Ressenti après la séance</legend>
                <ScaleSlider
                  min={-5}
                  max={5}
                  compact
                  value={draft.feeling === '' ? null : Number(draft.feeling)}
                  onChange={(value) => editDraft({ feeling: String(value) })}
                  label="Ressenti après la séance (-5 à +5)"
                  lowLabel="−5 : très pénible"
                  highLabel="+5 : très agréable"
                  format={(value) => (value > 0 ? `+${value}` : String(value))}
                />
                {draft.feeling !== '' ? (
                  <button type="button" className="link" onClick={() => editDraft({ feeling: '' })}>
                    Effacer le ressenti
                  </button>
                ) : (
                  <p className="ak-fine">Pas encore de réponse. Touchez un chiffre.</p>
                )}
              </fieldset>
            </>
          ) : null}
          {withReasons ? (
            <p>
              <label>
                Raison principale{' '}
                <select
                  value={draft.primaryReason}
                  disabled={locked}
                  onChange={(event) => editDraft({ primaryReason: event.target.value })}
                >
                  <option value="">Aucune</option>
                  {draft.primaryReason &&
                  !reasons.some((r) => String(r.id) === draft.primaryReason) ? (
                    <option value={draft.primaryReason}>Raison indisponible</option>
                  ) : null}
                  {reasons.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label_fr}
                    </option>
                  ))}
                </select>
              </label>
            </p>
          ) : null}
          {detailsShown && draft.status !== 'moved' ? (
            <details
              className="more-details"
              open={
                draft.status === 'rest_decision' ||
                draft.dayConditions.length > 0 ||
                draft.secondaryReasons.length > 0 ||
                draft.reasonFreeText !== ''
              }
            >
              <summary>Ajouter des précisions (facultatif)</summary>
              <fieldset className="ak-chips" disabled={locked}>
                <legend>Conditions du jour</legend>
                {DAY_CONDITIONS.map((condition) => (
                  <label key={condition.value}>
                    <input
                      type="checkbox"
                      checked={draft.dayConditions.includes(condition.value)}
                      onChange={() =>
                        editDraft({
                          dayConditions: toggleDayCondition(draft.dayConditions, condition.value),
                        })
                      }
                    />{' '}
                    {condition.label}
                  </label>
                ))}
              </fieldset>
              {withReasons ? (
                <>
                  <fieldset className="ak-chips" disabled={locked}>
                    <legend>Raisons secondaires — maximum 2</legend>
                    {reasons.map((reason) => (
                      <label key={reason.id}>
                        <input
                          type="checkbox"
                          checked={draft.secondaryReasons.includes(reason.id)}
                          onChange={(event) => {
                            const next = event.target.checked
                              ? [...draft.secondaryReasons, reason.id]
                              : draft.secondaryReasons.filter((id) => id !== reason.id);
                            if (next.length > 2) {
                              setError('Choisissez au maximum deux raisons secondaires.');
                              return;
                            }
                            editDraft({ secondaryReasons: next });
                          }}
                        />{' '}
                        {reason.label_fr}
                      </label>
                    ))}
                  </fieldset>
                  <p>
                    <label>
                      Précision facultative{' '}
                      <textarea
                        rows={2}
                        maxLength={280}
                        disabled={locked}
                        value={draft.reasonFreeText}
                        onChange={(event) => editDraft({ reasonFreeText: event.target.value })}
                      />
                    </label>
                  </p>
                  <p>
                    <small>
                      Ne saisissez pas d’informations médicales détaillées dans ce champ.
                    </small>
                  </p>
                </>
              ) : null}
            </details>
          ) : null}
          {detailsShown ? (
            <div className="ak-save">
              <button
                type="submit"
                className={answered ? 'btn now big' : 'btn soft big'}
                disabled={
                  busy ||
                  queued ||
                  saved ||
                  Boolean(fallbackInput) ||
                  Boolean(draft.potentiallySent) ||
                  draftConflict ||
                  localConflict ||
                  (draft.status === 'completed_adapted' &&
                    ![
                      draft.changedDuration,
                      draft.changedDistance,
                      draft.changedActivity,
                      draft.changedTiming,
                      draft.changedPerceivedIntensity,
                      draft.changedOther,
                    ].some(Boolean))
                }
              >
                {queued
                  ? 'Résultat en attente de synchronisation'
                  : busy
                    ? 'Enregistrement…'
                    : draft.status === 'moved'
                      ? 'Choisir le nouveau moment'
                      : 'Enregistrer'}
              </button>
            </div>
          ) : null}
          <SessionLabels sessionId={session.id} />
          <SessionAudience sessionId={session.id} />
          <SessionHelpLinks
            activityLabel={activityLabel ?? null}
            isToday={session.planned_date === todayInZone()}
          />
          <Link className="link ak-aside" to={`/seances/${session.id}/modifier`}>
            Modifier les détails de la séance
          </Link>
          {detailsShown ? (
            <details className="ak-draft">
              <summary>Mon brouillon</summary>
              <p className="ak-fine">
                Vos réponses en cours restent sur cet appareil pendant au maximum sept jours. Elles
                sont effacées à la déconnexion ou après enregistrement confirmé.
              </p>
              <div className="ak-quiet">
                <button
                  type="button"
                  className="link"
                  disabled={
                    busy ||
                    queued ||
                    localConflict ||
                    Boolean(fallbackInput) ||
                    Boolean(draft.potentiallySent)
                  }
                  onClick={() => void saveDraftNow()}
                >
                  Enregistrer le brouillon maintenant
                </button>
                <button
                  type="button"
                  className="link"
                  disabled={
                    busy ||
                    queued ||
                    localConflict ||
                    Boolean(fallbackInput) ||
                    Boolean(draft.potentiallySent)
                  }
                  onClick={() => void discardDraft()}
                >
                  Effacer le brouillon de résultat
                </button>
              </div>
            </details>
          ) : null}
          {draftStatus === 'saving' ? (
            <p role="status">Enregistrement du brouillon local…</p>
          ) : null}
          {draftStatus === 'saved' ? (
            <p role="status">Brouillon de résultat enregistré sur cet appareil.</p>
          ) : null}
        </form>
      ) : null}
    </section>
  );
}
