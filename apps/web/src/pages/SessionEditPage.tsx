import { ChevronLeftIcon, LoadingState } from '@myrte/ui';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { Link } from '../app/Link';
import {
  deletePlannedSession,
  getReasonCatalog,
  getSession,
  getSystemAndOwnActivityTypes,
  updatePlannedSession,
} from '@myrte/database';
import { DAY_MOMENTS, updatePlannedSessionSchema, type DayMoment } from '@myrte/domain';
import { DistanceField } from '../lib/DistanceField';
import { supabase } from '../lib/supabase';
import { formatPlanned, formatPlannedWeek } from '../lib/format-planned';
import { publicErrorMessage } from '../lib/user-errors';
import { confirmedSessionEdit } from '../session/session-edit-confirmation';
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
import { isUncertainNetworkFailure } from '../offline/network-fallback';
import {
  isSessionEditOutcomeUnconfirmed,
  readSessionEditDraft,
  sessionEditDraftId,
  toUpdateSessionInput,
  type SessionEditDraft,
} from '../offline/session-edit-draft';

type Activity = { id: string; label: string };
type Reason = { id: number; label_fr: string };
type SessionRow = {
  id: string;
  user_id: string;
  updated_at: string;
  origin: 'planned' | 'spontaneous';
  result_status: string | null;
  activity_type_id: string;
  planning_precision: 'datetime' | 'date' | 'week' | null;
  planned_date: string | null;
  planned_time: string | null;
  planned_moment?: string | null;
  plan_b_description?: string | null;
  planned_week_start: string | null;
  planned_duration_minutes: number | null;
  planned_distance_meters: number | null;
  intention_note: string | null;
};

function localDate(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function mondayOf(date: Date) {
  const value = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  value.setDate(value.getDate() - (value.getDay() || 7) + 1);
  return localDate(value);
}

function formFromSession(row: SessionRow): SessionEditDraft {
  return {
    sessionId: row.id,
    expectedUpdatedAt: row.updated_at,
    activityTypeId: row.activity_type_id,
    planningPrecision: row.planning_precision ?? 'date',
    plannedDate: row.planned_date ?? '',
    plannedTime: row.planned_time?.slice(0, 5) ?? '',
    plannedWeekStart: row.planned_week_start ?? mondayOf(new Date()),
    duration: row.planned_duration_minutes == null ? '' : String(row.planned_duration_minutes),
    distance: row.planned_distance_meters == null ? '' : String(row.planned_distance_meters),
    intentionNote: row.intention_note ?? '',
    primaryReasonId: '',
    secondaryReasonIds: [],
    reasonFreeText: '',
  };
}

function hasPlanningChange(session: SessionRow, draft: SessionEditDraft): boolean {
  return (
    session.planning_precision !== draft.planningPrecision ||
    (session.planned_date ?? null) !==
      (draft.planningPrecision === 'week' ? null : draft.plannedDate || null) ||
    (session.planned_time?.slice(0, 5) ?? null) !==
      (draft.planningPrecision === 'datetime' ? draft.plannedTime || null : null) ||
    (session.planned_week_start ?? null) !==
      (draft.planningPrecision === 'week' ? draft.plannedWeekStart || null : null)
  );
}

export function SessionEditPage() {
  const { user, session } = useAuth();
  const { sessionId } = useParams();
  // A refreshed JWT for the same UID is a different private form instance.
  // Only an opaque instance label goes in the React key, never a credential.
  return (
    <ScopedSessionEditPage
      key={`${user?.id ?? 'anonymous'}:${sessionId ?? 'none'}:${authSessionInstanceKey(session)}`}
    />
  );
}

function ScopedSessionEditPage() {
  const { user, session: authSession } = useAuth();
  const { sessionId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [session, setSession] = useState<SessionRow | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [reasons, setReasons] = useState<Reason[]>([]);
  const [draft, setDraft] = useState<SessionEditDraft | null>(null);
  const [ready, setReady] = useState(false);
  const [draftStatus, setDraftStatus] = useState<
    'restored' | 'saving' | 'saved' | 'unavailable' | null
  >(null);
  const [conflict, setConflict] = useState(false);
  const [localConflict, setLocalConflict] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const identityRef = useRef<string | null>(null);
  const authSessionRef = useRef(authSession);
  authSessionRef.current = authSession;
  const loadVersionRef = useRef(0);
  const revisionRef = useRef(0);
  const editedRef = useRef(false);
  const finishedRef = useRef(false);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const draftTokenRef = useRef<string | null>(null);
  const mutationLockRef = useRef(false);
  // A queued/debounced autosave must never overwrite the write-ahead
  // uncertain marker while a remote mutation is in flight.
  const remoteMutationPendingRef = useRef(false);

  function sameEditor(owner: string, id: string) {
    return identityRef.current === owner + ':' + id;
  }

  async function sameServerAccount(owner: string, id: string, token: string) {
    if (!token || !sameEditor(owner, id) || authSessionRef.current?.access_token !== token)
      return false;
    try {
      const { data, error: authError } = await supabase.auth.getSession();
      return (
        !authError &&
        data.session?.user.id === owner &&
        data.session.access_token === token &&
        authSessionRef.current?.access_token === token &&
        sameEditor(owner, id)
      );
    } catch {
      return false;
    }
  }

  const changed = Boolean(session && draft && hasPlanningChange(session, draft));
  const busy = loading || submitting || deleting;

  function editDraft(patch: Partial<SessionEditDraft>) {
    if (
      mutationLockRef.current ||
      remoteMutationPendingRef.current ||
      uncertain ||
      conflict ||
      localConflict ||
      draft?.uncertainOperation
    )
      return;
    revisionRef.current += 1;
    editedRef.current = true;
    setDraft((previous) => (previous ? { ...previous, ...patch } : previous));
    setError(null);
  }

  async function persistDraft(snapshot: SessionEditDraft, userId: string) {
    const outcome = await saveDraftGuarded(
      {
        id: sessionEditDraftId(userId, snapshot.sessionId),
        userId,
        kind: 'session_edit',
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

  async function preserveLatestDraft(snapshot: SessionEditDraft, owner: string) {
    const id = snapshot.sessionId;
    const revision = revisionRef.current;
    // All autosaves, manual saves and submit-time writes go through the same
    // queue. A fast submit must not lose its last edit if the RPC response is
    // lost and the browser is closed before the debounce timer fires.
    writeQueueRef.current = writeQueueRef.current
      .catch(() => {})
      .then(async () => {
        if (!sameEditor(owner, id) || finishedRef.current || revision !== revisionRef.current)
          return;
        await persistDraft(snapshot, owner);
      });
    await writeQueueRef.current;
    return sameEditor(owner, id) && revision === revisionRef.current;
  }

  async function releaseDefinitivelyRejectedIntent(snapshot: SessionEditDraft, owner: string) {
    // Only a real, non-transport server rejection can clear the durable
    // potentially-dispatched marker. Missing/ambiguous responses keep it.
    const clean = { ...snapshot, uncertainOperation: undefined };
    try {
      if (!(await preserveLatestDraft(clean, owner))) return false;
      if (!sameEditor(owner, snapshot.sessionId)) return false;
      setDraft(clean);
      return true;
    } catch {
      if (sameEditor(owner, snapshot.sessionId)) setUncertain(true);
      return false;
    }
  }

  async function load(restore = true) {
    const userId = user?.id;
    const id = sessionId;
    if (!id || !userId) {
      setError('Identifiant de séance ou connexion manquant.');
      setLoading(false);
      return;
    }
    const key = userId + ':' + id;
    const token = authSession?.access_token;
    const version = ++loadVersionRef.current;
    const editVersion = revisionRef.current;
    setLoading(true);
    setError(null);
    try {
      const [sessionResult, activityResult, reasonResult] = await Promise.all([
        getSession(supabase, id),
        getSystemAndOwnActivityTypes(supabase),
        getReasonCatalog(supabase),
      ]);
      if (version !== loadVersionRef.current || identityRef.current !== key) return;
      if (!token || !(await sameServerAccount(userId, id, token))) return;
      if (sessionResult.error) {
        setError(publicErrorMessage(sessionResult.error, 'session'));
        setSession(null);
        return;
      }
      const row = sessionResult.data as SessionRow | null;
      if (
        !row ||
        row.id !== id ||
        row.user_id !== userId ||
        (row.origin !== 'planned' && row.origin !== 'spontaneous')
      ) {
        setError('Séance introuvable ou inaccessible.');
        setSession(null);
        return;
      }
      setSession(row);
      if (activityResult.error) setError(publicErrorMessage(activityResult.error, 'session'));
      else if (
        !Array.isArray(activityResult.data) ||
        !activityResult.data.every(
          (item: unknown) =>
            Boolean(item) &&
            typeof item === 'object' &&
            !Array.isArray(item) &&
            typeof (item as Activity).id === 'string' &&
            typeof (item as Activity).label === 'string',
        )
      ) {
        setError('Impossible de vérifier la liste des activités disponibles.');
      } else setActivities(activityResult.data as Activity[]);
      if (reasonResult.error) setError(publicErrorMessage(reasonResult.error, 'session'));
      else if (
        !Array.isArray(reasonResult.data) ||
        !reasonResult.data.every(
          (item: unknown) =>
            Boolean(item) &&
            typeof item === 'object' &&
            !Array.isArray(item) &&
            typeof (item as Reason).id === 'number' &&
            typeof (item as Reason).label_fr === 'string',
        )
      ) {
        setError('Impossible de vérifier les raisons de déplacement disponibles.');
      } else setReasons(reasonResult.data as Reason[]);

      let recovered: SessionEditDraft | null = null;
      let recoveredToken: string | null = null;
      let unavailable = false;
      let unreadable = false;
      if (restore) {
        try {
          await clearExpiredLocalData();
          const local = await getDraft(sessionEditDraftId(userId, id), userId);
          const inspected = inspectLocalDraft(
            local,
            'session_edit',
            readSessionEditDraft,
            (draft) => draft.sessionId === id,
          );
          recoveredToken = local?.revisionToken ?? null;
          unreadable = inspected.status === 'unreadable';
          if (inspected.status === 'restored') recovered = inspected.draft;
        } catch {
          unavailable = true;
          unreadable = true;
        }
      }
      if (version !== loadVersionRef.current || identityRef.current !== key) return;
      if (!token || !(await sameServerAccount(userId, id, token))) return;
      if (editVersion !== revisionRef.current) return;

      draftTokenRef.current = recoveredToken;
      setLocalConflict(unreadable);
      setDraft(recovered ?? formFromSession(row));
      setUncertain(isSessionEditOutcomeUnconfirmed(recovered));
      setConflict(Boolean(recovered && recovered.expectedUpdatedAt !== row.updated_at));
      setDraftStatus(unavailable || unreadable ? 'unavailable' : recovered ? 'restored' : null);
      if (unreadable) {
        setError(
          'Un brouillon local existe mais son contenu ne peut pas être vérifié. La copie est protégée et ne sera pas remplacée automatiquement.',
        );
      }
      editedRef.current = false;
      setReady(true);
    } catch (cause) {
      if (version === loadVersionRef.current && identityRef.current === key) {
        setError(publicErrorMessage(cause, 'session'));
      }
    } finally {
      if (version === loadVersionRef.current && identityRef.current === key) setLoading(false);
    }
  }

  useEffect(() => {
    identityRef.current = user?.id && sessionId ? user.id + ':' + sessionId : null;
    loadVersionRef.current += 1;
    revisionRef.current += 1;
    editedRef.current = false;
    finishedRef.current = false;
    setSession(null);
    setDraft(null);
    setActivities([]);
    setReasons([]);
    setReady(false);
    setConflict(false);
    setLocalConflict(false);
    draftTokenRef.current = null;
    setUncertain(false);
    setDraftStatus(null);
    setLoading(true);
    void load();
    return () => {
      loadVersionRef.current += 1;
      identityRef.current = null;
    };
  }, [sessionId, user?.id]);

  useEffect(() => {
    if (
      !draft ||
      !ready ||
      !user?.id ||
      !editedRef.current ||
      finishedRef.current ||
      localConflict ||
      uncertain ||
      conflict ||
      draft.uncertainOperation ||
      remoteMutationPendingRef.current
    )
      return;
    const userId = user.id;
    const key = userId + ':' + draft.sessionId;
    const revision = revisionRef.current;
    let active = true;
    setDraftStatus('saving');
    const timer = setTimeout(() => {
      writeQueueRef.current = writeQueueRef.current
        .catch(() => {})
        .then(async () => {
          if (
            identityRef.current !== key ||
            finishedRef.current ||
            revision !== revisionRef.current ||
            remoteMutationPendingRef.current
          )
            return;
          await persistDraft(draft, userId);
        });
      void writeQueueRef.current.then(
        () => {
          if (active && identityRef.current === key && revision === revisionRef.current)
            setDraftStatus('saved');
        },
        () => {
          if (active && identityRef.current === key && revision === revisionRef.current)
            setDraftStatus('unavailable');
        },
      );
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [draft, ready, user?.id, localConflict]);

  async function saveDraftNow() {
    if (
      !draft ||
      !user?.id ||
      busy ||
      finishedRef.current ||
      localConflict ||
      uncertain ||
      conflict ||
      draft.uncertainOperation ||
      mutationLockRef.current
    )
      return;
    const userId = user.id;
    const key = userId + ':' + draft.sessionId;
    const revision = revisionRef.current;
    setDraftStatus('saving');
    writeQueueRef.current = writeQueueRef.current
      .catch(() => {})
      .then(async () => {
        if (identityRef.current !== key || finishedRef.current || revision !== revisionRef.current)
          return;
        await persistDraft(draft, userId);
      });
    try {
      await writeQueueRef.current;
      if (identityRef.current === key && revision === revisionRef.current) setDraftStatus('saved');
    } catch {
      if (identityRef.current === key && revision === revisionRef.current)
        setDraftStatus('unavailable');
    }
  }

  async function finishDraft(userId: string, id: string): Promise<boolean> {
    finishedRef.current = true;
    revisionRef.current += 1;
    await writeQueueRef.current.catch(() => {});
    try {
      const outcome = await removeDraftGuarded(
        sessionEditDraftId(userId, id),
        userId,
        draftTokenRef.current,
      );
      if (outcome === 'conflict') {
        setLocalConflict(true);
        setDraftStatus('unavailable');
        return false;
      }
      if (outcome !== 'deleted') throw new Error('local_draft_privacy_changed');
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
    if (!session || !user || busy || localConflict || mutationLockRef.current) return;
    const userId = user.id;
    const id = session.id;
    const token = authSession?.access_token;
    if (
      !token ||
      !window.confirm(
        'Effacer uniquement le brouillon de modification sur cet appareil ? ' +
          'La séance enregistrée sur le serveur ne sera pas modifiée.',
      )
    )
      return;
    // Keep the original identity across a blocking confirmation dialog.
    if (!(await sameServerAccount(userId, id, token))) return;
    const key = userId + ':' + id;
    setSubmitting(true);
    setError(null);
    try {
      // A conflict or uncertain network outcome means the session object on
      // this page cannot be trusted. Read the current server revision before
      // abandoning the local copy or allowing any subsequent mutation.
      const result = await getSession(supabase, id);
      if (!(await sameServerAccount(userId, id, token))) return;
      if (result.error || !result.data) {
        setError('Impossible de vérifier la séance actuelle. Votre brouillon n’a pas été effacé.');
        return;
      }
      const latest = result.data as SessionRow;
      if (
        latest.id !== id ||
        (latest as SessionRow & { user_id?: string }).user_id !== userId ||
        latest.origin !== 'planned' ||
        latest.result_status
      ) {
        setError('Cette séance ne peut plus être modifiée. Le brouillon local reste conservé.');
        return;
      }

      finishedRef.current = true;
      revisionRef.current += 1;
      await writeQueueRef.current.catch(() => {});
      if (identityRef.current !== key) return;
      const removed = await removeDraftGuarded(
        sessionEditDraftId(userId, id),
        userId,
        draftTokenRef.current,
      );
      if (removed === 'conflict') {
        setLocalConflict(true);
        setError('Ce brouillon a changé dans un autre onglet : il n’a pas été effacé.');
        return;
      }
      if (removed !== 'deleted') throw new Error('local_draft_privacy_changed');
      draftTokenRef.current = null;
      editedRef.current = false;
      setSession(latest);
      setDraft(formFromSession(latest));
      setConflict(false);
      setUncertain(false);
      setDraftStatus(null);
      setError(null);
      setReady(true);
    } catch {
      setError(
        'Impossible d’effacer le brouillon ou de relire la séance. La reprise automatique est bloquée.',
      );
      setDraftStatus('unavailable');
    } finally {
      finishedRef.current = false;
      setSubmitting(false);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !session ||
      !draft ||
      !ready ||
      !user ||
      busy ||
      conflict ||
      uncertain ||
      localConflict ||
      mutationLockRef.current
    )
      return;
    if (session.origin !== 'planned' || session.result_status) return;

    if (activities.length === 0 || !activities.some((a) => a.id === draft.activityTypeId)) {
      setError('L’activité choisie n’est plus disponible. Vérifiez vos choix.');
      return;
    }
    if (
      changed &&
      reasons.length === 0 &&
      (draft.primaryReasonId !== '' || draft.secondaryReasonIds.length > 0 || draft.reasonFreeText)
    ) {
      setError(
        'Le catalogue des raisons est indisponible. Rechargez la page avant de renseigner un déplacement.',
      );
      return;
    }
    if (
      changed &&
      (draft.secondaryReasonIds.some((id) => !reasons.some((reason) => reason.id === id)) ||
        (draft.primaryReasonId !== '' &&
          !reasons.some((reason) => reason.id === draft.primaryReasonId)))
    ) {
      setError('Une raison de ce brouillon n’est plus disponible.');
      return;
    }
    const input = toUpdateSessionInput(draft, changed, session);
    const parsed = updatePlannedSessionSchema.safeParse(input);
    if (!parsed.success) {
      setError(
        'Vérifiez la date, les mesures et les raisons. Une raison ne peut pas être principale et secondaire.',
      );
      return;
    }

    const owner = user.id;
    const id = session.id;
    const token = authSession?.access_token;
    if (!token) return;
    mutationLockRef.current = true;
    remoteMutationPendingRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      if (!(await sameServerAccount(owner, id, token))) return;
      // Persist the in-flight marker BEFORE the RPC so a process crash, lost
      // response or immediate reload cannot turn this into a fresh submission.
      const prepared = { ...draft, uncertainOperation: 'update' as const };
      if (!(await preserveLatestDraft(prepared, owner))) return;
      if (!sameEditor(owner, id)) return;
      setDraft(prepared);
      if (
        !(await isDraftRevisionCurrent(sessionEditDraftId(owner, id), owner, draftTokenRef.current))
      ) {
        if (sameEditor(owner, id)) {
          setLocalConflict(true);
          setError(
            'Le brouillon a changé dans un autre onglet. Aucun enregistrement n’a été envoyé.',
          );
        }
        return;
      }
      // The IndexedDB check may have yielded while Auth was switching.
      if (!(await sameServerAccount(owner, id, token))) return;
      const result = await updatePlannedSession(supabase, input);
      if (!(await sameServerAccount(owner, id, token))) return;
      if (result.error) {
        if (!isUncertainNetworkFailure(result.error)) {
          if (!(await releaseDefinitivelyRejectedIntent(draft, owner))) {
            if (sameEditor(owner, id)) {
              setUncertain(true);
              setError(
                'Impossible de confirmer la correction du brouillon local après le refus du serveur. Aucun nouvel envoi n’est autorisé.',
              );
            }
            return;
          }
        }
        if (!sameEditor(owner, id)) return;
        if (result.error.code === '40001') {
          setConflict(true);
          setError(
            'Cette séance a changé sur le serveur. Votre brouillon est conservé ; relisez la séance avant de repartir.',
          );
        } else if (isUncertainNetworkFailure(result.error)) {
          setUncertain(true);
          setError(
            'La modification n’a pas pu être confirmée. Elle a peut-être été enregistrée : consultez la séance avant toute nouvelle tentative.',
          );
        } else {
          setError(publicErrorMessage(result.error, 'session'));
        }
        return;
      }
      if (!confirmedSessionEdit(result.data, owner, input)) {
        setUncertain(true);
        setError(
          'Le serveur n’a pas confirmé cette modification. Aucun nouvel envoi ne sera effectué automatiquement.',
        );
        return;
      }
      if (!(await finishDraft(owner, id))) {
        setError(
          'La modification ou suppression est peut-être déjà enregistrée, mais le brouillon local n’a pas pu être nettoyé. Aucun autre envoi n’est autorisé.',
        );
        return;
      }
      if (!sameEditor(owner, id)) return;
      navigate(`/seances/${id}`, { replace: true });
    } catch (cause) {
      if (!sameEditor(owner, id)) return;
      if (cause instanceof Error && cause.message === 'local_draft_concurrent_change') {
        setLocalConflict(true);
        setError(
          'Le brouillon a changé dans un autre onglet. Aucun enregistrement serveur n’a été envoyé.',
        );
        return;
      }
      if (isUncertainNetworkFailure(cause)) {
        setUncertain(true);
        setError(
          'La réponse du serveur est incertaine. Vérifiez l’état de la séance avant de réessayer.',
        );
      } else {
        setError(publicErrorMessage(cause, 'session'));
      }
    } finally {
      remoteMutationPendingRef.current = false;
      mutationLockRef.current = false;
      if (sameEditor(owner, id)) setSubmitting(false);
    }
  }

  async function onDelete() {
    if (
      !session ||
      !draft ||
      !ready ||
      !user ||
      busy ||
      uncertain ||
      conflict ||
      localConflict ||
      mutationLockRef.current
    )
      return;
    const owner = user.id;
    const id = session.id;
    const token = authSession?.access_token;
    if (
      !token ||
      !window.confirm('Supprimer cette séance prévue ? Cette action ne peut pas être annulée.')
    )
      return;
    // A blocking native dialog can outlive the original JWT and account.
    if (!(await sameServerAccount(owner, id, token))) return;
    mutationLockRef.current = true;
    remoteMutationPendingRef.current = true;
    setDeleting(true);
    setError(null);
    try {
      if (!(await sameServerAccount(owner, id, token))) return;
      const prepared = { ...draft, uncertainOperation: 'delete' as const };
      if (!(await preserveLatestDraft(prepared, owner))) return;
      if (!sameEditor(owner, id)) return;
      setDraft(prepared);
      if (
        !(await isDraftRevisionCurrent(sessionEditDraftId(owner, id), owner, draftTokenRef.current))
      ) {
        if (sameEditor(owner, id)) {
          setLocalConflict(true);
          setError(
            'Un autre onglet possède un brouillon plus récent. La suppression serveur n’a pas été lancée.',
          );
        }
        return;
      }
      if (!(await sameServerAccount(owner, id, token))) return;
      const result = await deletePlannedSession(supabase, {
        sessionId: id,
        expectedUpdatedAt: session.updated_at,
      });
      if (!(await sameServerAccount(owner, id, token))) return;
      if (result.error) {
        if (!isUncertainNetworkFailure(result.error)) {
          if (!(await releaseDefinitivelyRejectedIntent(draft, owner))) {
            if (sameEditor(owner, id)) {
              setUncertain(true);
              setError(
                'Impossible de confirmer la correction du brouillon local après le refus du serveur. Aucun nouvel envoi n’est autorisé.',
              );
            }
            return;
          }
        }
        if (!sameEditor(owner, id)) return;
        if (result.error.code === '40001') {
          setConflict(true);
          setError(
            'Cette séance a changé sur le serveur. Rechargez son état avant toute suppression.',
          );
        } else if (isUncertainNetworkFailure(result.error)) {
          setUncertain(true);
          setError(
            'La suppression n’a pas été confirmée. Elle peut avoir abouti : ne recommencez pas avant vérification.',
          );
        } else {
          setError(publicErrorMessage(result.error, 'session'));
        }
        return;
      }
      if (result.data !== session.id) {
        setUncertain(true);
        setError(
          'La suppression n’a pas reçu de confirmation exploitable du serveur. Vérifiez la liste des séances.',
        );
        return;
      }
      if (!(await finishDraft(owner, id))) {
        setError(
          'La modification ou suppression est peut-être déjà enregistrée, mais le brouillon local n’a pas pu être nettoyé. Aucun autre envoi n’est autorisé.',
        );
        return;
      }
      if (!sameEditor(owner, id)) return;
      navigate('/semaine', { replace: true });
    } catch (cause) {
      if (!sameEditor(owner, id)) return;
      if (isUncertainNetworkFailure(cause)) {
        setUncertain(true);
        setError(
          'Une coupure empêche de confirmer la suppression. Ne relancez pas cette action sans vérifier les séances.',
        );
      } else {
        setError(publicErrorMessage(cause, 'session'));
      }
    } finally {
      remoteMutationPendingRef.current = false;
      mutationLockRef.current = false;
      if (sameEditor(owner, id)) setDeleting(false);
    }
  }

  if (loading) return <LoadingState label="Chargement de la séance et du brouillon local…" />;
  if (error && !session)
    return (
      <section>
        <h1>Modification de séance</h1>
        <p role="alert">{error}</p>
        <button type="button" onClick={() => void load()}>
          Réessayer le chargement
        </button>
        <p>
          Si la dernière opération était une suppression non confirmée, une séance introuvable ou
          inaccessible ne prouve pas à elle seule qu’elle a été supprimée.
        </p>
        <p>
          <Link to="/semaine">Retour à mes séances sans nouvel envoi</Link>
        </p>
      </section>
    );
  if (!session) return <p role="alert">Séance introuvable.</p>;
  if (session.origin !== 'planned' || session.result_status) {
    return (
      <section>
        <h1>Séance non modifiable</h1>
        <p>Cette séance n’est plus dans un état modifiable.</p>
        <p>
          <Link to={`/seances/${session.id}`}>Retour à la séance</Link>
        </p>
      </section>
    );
  }

  // « Déplacer » ne demande que le nouveau moment ; le reste se déplie.
  const moving = searchParams.get('move') === '1';
  const locked =
    busy || uncertain || conflict || localConflict || Boolean(draft?.uncertainOperation);
  const saved = formFromSession(session);
  const detailsEdited =
    draft !== null &&
    (draft.activityTypeId !== saved.activityTypeId ||
      draft.duration !== saved.duration ||
      draft.distance !== saved.distance ||
      draft.intentionNote !== saved.intentionNote);
  const activityLabel = activities.find((a) => a.id === session.activity_type_id)?.label;
  const activityField = draft ? (
    <label>
      Activité
      <select
        required
        value={draft.activityTypeId}
        disabled={locked}
        onChange={(event) => editDraft({ activityTypeId: event.target.value })}
      >
        {draft.activityTypeId && !activities.some((a) => a.id === draft.activityTypeId) ? (
          <option value={draft.activityTypeId}>
            Activité indisponible — sélectionnez une autre activité
          </option>
        ) : null}
        {activities.map((a) => (
          <option key={a.id} value={a.id}>
            {a.label}
          </option>
        ))}
      </select>
    </label>
  ) : null;
  const measureFields = draft ? (
    <>
      <label>
        Durée prévue (min)
        <input
          type="number"
          min={1}
          max={10080}
          value={draft.duration}
          disabled={locked}
          onChange={(event) => editDraft({ duration: event.target.value })}
        />
      </label>
      <DistanceField
        label="Distance prévue"
        activityLabel={activities.find((a) => a.id === draft.activityTypeId)?.label}
        id="planned-distance"
        value={draft.distance}
        disabled={locked}
        onChange={(distance) => editDraft({ distance })}
      />
    </>
  ) : null;
  const planBField = draft ? (
    <label>
      Mon Plan B, si ce n’est pas possible
      <input
        maxLength={200}
        autoComplete="off"
        value={draft.planB ?? session.plan_b_description ?? ''}
        disabled={locked}
        onChange={(event) => editDraft({ planB: event.target.value })}
      />
    </label>
  ) : null;
  const noteField = draft ? (
    <label>
      Note d’intention
      <textarea
        rows={2}
        maxLength={500}
        value={draft.intentionNote}
        disabled={locked}
        onChange={(event) => editDraft({ intentionNote: event.target.value })}
      />
    </label>
  ) : null;

  return (
    <section className="ak-page" aria-labelledby="edit-session-title">
      <header className="ak-head">
        <Link className="ak-back" to={`/seances/${session.id}`}>
          <ChevronLeftIcon size={18} />
          Retour sans modifier
        </Link>
        <h1 id="edit-session-title" className="h1">
          {moving ? 'Déplacer / reporter la séance' : 'Modifier la séance'}
        </h1>
        <p className="lead">
          {activityLabel ? <strong>{activityLabel}</strong> : null}
          {activityLabel ? ' · ' : ''}
          {session.planned_week_start && !session.planned_date
            ? formatPlannedWeek(session.planned_week_start)
            : formatPlanned(session.planned_date, session.planned_time)}
        </p>
      </header>
      {draftStatus === 'restored' ? (
        <p role="status">Brouillon de modification récupéré sur cet appareil.</p>
      ) : null}
      {draftStatus === 'unavailable' ? (
        <p role="status">La sauvegarde du brouillon local n’a pas pu être confirmée.</p>
      ) : null}

      {localConflict ? (
        <div>
          <p role="alert">
            La copie locale est protégée : elle peut avoir changé dans un autre onglet ou contenir
            des données devenues illisibles. Aucune écriture ni suppression automatique n’est
            autorisée.
          </p>
          <p>
            Copiez les champs visibles si nécessaire avant de recharger le brouillon enregistré sur
            cet appareil.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (
                window.confirm(
                  'Charger le brouillon enregistré sur cet appareil ? Les modifications encore visibles ici mais non sauvegardées seront perdues.',
                )
              ) {
                editedRef.current = false;
                revisionRef.current += 1;
                void load();
              }
            }}
          >
            Recharger le brouillon de cet appareil
          </button>
        </div>
      ) : null}
      {conflict ? (
        <div>
          <p role="alert">
            Cette séance a été modifiée sur le serveur depuis votre brouillon. Vos réponses locales
            sont conservées, mais aucune nouvelle écriture n'est autorisée avec cette ancienne
            version.
          </p>
          <p>
            <Link to="/parametres/donnees">Télécharger mes saisies locales</Link> avant de reprendre
            si nécessaire.
          </p>
          <button type="button" disabled={busy} onClick={() => void discardDraft()}>
            Abandonner le brouillon et reprendre la version serveur
          </button>
        </div>
      ) : null}
      {uncertain ? (
        <div>
          <p role="alert">
            L’issue de la dernière opération est incertaine. Ne recommencez pas la modification ou
            la suppression sans vérifier l’état enregistré.
          </p>
          <button type="button" disabled={busy} onClick={() => void load()}>
            Actualiser l’état de la séance, sans nouvel envoi
          </button>{' '}
          <button
            type="button"
            disabled={busy || localConflict}
            onClick={() => void discardDraft()}
          >
            Abandonner cette tentative et reprendre la version serveur
          </button>
          <p>
            <small>
              Abandonner vérifie d’abord la séance sur le serveur et demande votre confirmation.
              Cela n’envoie aucune nouvelle modification.
            </small>
          </p>
        </div>
      ) : null}

      {error ? <p role="alert">{error}</p> : null}

      {draft ? (
        <form className="ak-form" onSubmit={onSubmit} aria-busy={submitting}>
          <div className="ak-pair">
            {moving ? null : activityField}
            <label className={moving ? 'ak-wide' : undefined}>
              Précision
              <select
                value={draft.planningPrecision}
                disabled={locked}
                onChange={(event) =>
                  editDraft({
                    planningPrecision: event.target.value as SessionEditDraft['planningPrecision'],
                  })
                }
              >
                <option value="datetime">Jour et heure</option>
                <option value="date">Jour</option>
                <option value="week">À placer dans la semaine</option>
              </select>
            </label>
            {draft.planningPrecision !== 'week' ? (
              <label>
                Date
                <input
                  type="date"
                  required
                  value={draft.plannedDate}
                  disabled={locked}
                  onChange={(event) => editDraft({ plannedDate: event.target.value })}
                />
              </label>
            ) : null}
            {draft.planningPrecision === 'datetime' ? (
              <label>
                Heure
                <input
                  type="time"
                  required
                  value={draft.plannedTime}
                  disabled={locked}
                  onChange={(event) => editDraft({ plannedTime: event.target.value })}
                />
              </label>
            ) : null}
            {draft.planningPrecision === 'date' ? (
              <label>
                Moment (facultatif)
                <select
                  value={draft.plannedMoment ?? session.planned_moment ?? ''}
                  disabled={locked}
                  onChange={(event) =>
                    editDraft({ plannedMoment: event.target.value as DayMoment | '' })
                  }
                >
                  <option value="">Aucun</option>
                  {DAY_MOMENTS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            {draft.planningPrecision === 'week' ? (
              <label>
                Lundi de la semaine
                <input
                  type="date"
                  required
                  value={draft.plannedWeekStart}
                  disabled={locked}
                  onChange={(event) => editDraft({ plannedWeekStart: event.target.value })}
                />
              </label>
            ) : null}
          </div>
          {moving ? (
            <details className="more-details" open={detailsEdited}>
              <summary>Changer aussi l’activité ou la durée</summary>
              <div className="ak-pair">
                {activityField}
                {measureFields}
              </div>
              {planBField}
              {noteField}
            </details>
          ) : (
            <>
              <div className="ak-pair">{measureFields}</div>
              {planBField}
              {noteField}
            </>
          )}
          {changed ? (
            <fieldset className="ak-context" disabled={locked}>
              <legend>Contexte du déplacement — facultatif</legend>
              <p>
                <label>
                  Raison principale{' '}
                  <select
                    value={draft.primaryReasonId}
                    onChange={(event) =>
                      editDraft({
                        primaryReasonId: event.target.value ? Number(event.target.value) : '',
                      })
                    }
                  >
                    <option value="">Aucune</option>
                    {draft.primaryReasonId !== '' &&
                    !reasons.some((r) => r.id === draft.primaryReasonId) ? (
                      <option value={draft.primaryReasonId}>Raison indisponible</option>
                    ) : null}
                    {reasons.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label_fr}
                      </option>
                    ))}
                  </select>
                </label>
              </p>
              <details
                className="more-details"
                open={draft.secondaryReasonIds.length > 0 || draft.reasonFreeText !== ''}
              >
                <summary>Ajouter des précisions (facultatif)</summary>
                <fieldset className="ak-chips">
                  <legend>Raisons secondaires — maximum 2</legend>
                  {reasons.map((r) => (
                    <label key={r.id}>
                      <input
                        type="checkbox"
                        checked={draft.secondaryReasonIds.includes(r.id)}
                        onChange={(event) => {
                          const next = event.target.checked
                            ? [...draft.secondaryReasonIds, r.id]
                            : draft.secondaryReasonIds.filter((id) => id !== r.id);
                          if (next.length > 2) {
                            setError('Choisissez au maximum deux raisons secondaires.');
                            return;
                          }
                          editDraft({ secondaryReasonIds: next });
                        }}
                      />{' '}
                      {r.label_fr}
                    </label>
                  ))}
                </fieldset>
                <p>
                  <label>
                    Précision facultative{' '}
                    <textarea
                      rows={2}
                      maxLength={280}
                      value={draft.reasonFreeText}
                      onChange={(event) => editDraft({ reasonFreeText: event.target.value })}
                    />
                  </label>
                </p>
                <p>
                  <small>Ne saisissez pas d’informations médicales détaillées dans ce champ.</small>
                </p>
              </details>
            </fieldset>
          ) : null}
          <div className="ak-save">
            <button
              type="submit"
              className="btn now big"
              disabled={
                busy || !ready || conflict || localConflict || uncertain || activities.length === 0
              }
            >
              {submitting ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
          <details className="ak-draft">
            <summary>Mon brouillon</summary>
            <p className="ak-fine">
              Vos modifications en cours restent sur cet appareil pendant au maximum sept jours.
              Rien n’est envoyé avant « Enregistrer ».
            </p>
            <div className="ak-quiet">
              <button
                type="button"
                className="link"
                disabled={locked || !ready}
                onClick={() => void saveDraftNow()}
              >
                Enregistrer le brouillon maintenant
              </button>
              <button
                type="button"
                className="link"
                disabled={busy || !ready || localConflict}
                onClick={() => void discardDraft()}
              >
                Effacer le brouillon de modification
              </button>
            </div>
          </details>
        </form>
      ) : null}

      {draftStatus === 'saving' ? <p role="status">Enregistrement du brouillon local…</p> : null}
      {draftStatus === 'saved' ? (
        <p role="status">Brouillon de modification enregistré sur cet appareil.</p>
      ) : null}
      {moving ? null : (
        <button
          type="button"
          className="link ak-aside ak-danger"
          disabled={busy || conflict || localConflict || uncertain}
          onClick={() => void onDelete()}
        >
          {deleting ? 'Suppression…' : 'Supprimer cette séance'}
        </button>
      )}
    </section>
  );
}
