import { ChevronLeftIcon, ChevronRightIcon, LoadingState, PlusIcon, StatusMark } from '@myrte/ui';
import { hourLabel } from '../lib/format-planned';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Link } from '../app/Link';
import {
  createPlannedSession,
  findOwnSessionReceipt,
  getMyProfile,
  getSystemAndOwnActivityTypes,
  getWeekSessions,
} from '@myrte/database';
import {
  DAY_MOMENTS,
  dayMomentLabel,
  type CreatePlannedSessionInput,
  type DayMoment,
} from '@myrte/domain';
import { WeekAdjust } from '../routine/WeekAdjust';
import { DistanceField } from '../lib/DistanceField';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { confirmedOwnSessionReceipt } from '../lib/read-only-receipt';
import { useAuth } from '../auth/AuthProvider';
import { isOfflineMutationIdentityCollision, queueOfflineMutation } from '../offline/mutations';
import {
  cacheActivityCatalog,
  cachedActivityCatalogSchema,
  readCachedActivityCatalog,
} from '../offline/activity-catalog';
import {
  clearExpiredLocalData,
  getDraft,
  isDraftRevisionCurrent,
  removeDraftGuarded,
  saveDraftGuarded,
} from '../offline/drafts';
import {
  defaultPlannedFormDraft,
  plannedDraftToCreateInput,
  plannedFormDraftId,
  readPlannedFormDraft,
  suggestedPlannedDate,
  type PlannedFormDraft,
} from '../offline/planned-form-draft';
import {
  isUncertainNetworkFailure,
  saveUncertainSubmissionLocally,
} from '../offline/network-fallback';
import { isConfirmedOfflineReplay } from '../offline/replay-confirmation';
import {
  requireWeekSessions,
  visibleWeekRead,
  type WeekReadState,
  type WeekSessionRow,
} from '../week/week-read-state';
import { sessionMark } from '../week/session-mark';
import { spontaneousSessionDate } from '../week/week-date';
import { inspectLocalDraft } from '../offline/draft-restore-validation';
import { authSessionInstanceKey } from '../lib/auth-session-instance';
import { getPendingCreationRequestStatus } from '../offline/creation-queue';

type Activity = { id: string; label: string };
type SessionRow = WeekSessionRow;

function toIsoDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function mondayOf(date: Date) {
  const value = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const day = value.getDay() || 7;
  value.setDate(value.getDate() - day + 1);
  return value;
}

function addDays(isoDate: string, days: number) {
  const value = new Date(`${isoDate}T12:00:00`);
  value.setDate(value.getDate() + days);
  return toIsoDate(value);
}

function formatDay(isoDate: string) {
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(`${isoDate}T12:00:00`));
}

const FROM_WEEK = { from: { to: '/semaine', label: 'Ma semaine' } };
const dayName = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' });
const dayMonth = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const at = (isoDate: string) => new Date(`${isoDate}T12:00:00`);

export function WeekPage() {
  const { user, session } = useAuth();
  // A new JWT (even for the same UID) immediately unmounts sensitive drafts.
  // Never expose a credential in the React key.
  return <AccountWeekPage key={`${user?.id ?? 'signed-out'}:${authSessionInstanceKey(session)}`} />;
}

function AccountWeekPage() {
  const { user, session: authSession } = useAuth();
  const [searchParams] = useSearchParams();
  const initialWeek = toIsoDate(mondayOf(new Date()));
  const [draft, setDraft] = useState<PlannedFormDraft>(() =>
    defaultPlannedFormDraft(
      initialWeek,
      searchParams.get('mode') === 'souple' ? 'week' : 'datetime',
    ),
  );
  const weekStart = draft.weekStart;
  const precision = draft.precision;
  const [draftReady, setDraftReady] = useState(false);
  const [localConflict, setLocalConflict] = useState(false);
  const [draftStatus, setDraftStatus] = useState<
    'restored' | 'saving' | 'saved' | 'unavailable' | null
  >(null);
  const editedRef = useRef(false);
  const draftRevisionRef = useRef(0);
  const finishedRef = useRef(false);
  const activeUserRef = useRef<string | null>(user?.id ?? null);
  const currentAuthRef = useRef(authSession);
  currentAuthRef.current = authSession;
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const draftTokenRef = useRef<string | null>(null);
  const refreshRevisionRef = useRef(0);
  const mountedRef = useRef(true);
  const createLockRef = useRef(false);
  const remoteCreatePendingRef = useRef(false);
  const currentUserId = user?.id ?? null;
  const [activities, setActivities] = useState<Activity[]>([]);
  const [weekRead, setWeekRead] = useState<WeekReadState>({
    ownerId: null,
    authSession: null,
    weekStart: null,
    phase: 'loading',
    rows: [],
    timezone: null,
    error: null,
  });
  // This is derived at render time, before effects from a changed week or
  // refreshed auth session can clear an old result.
  const currentWeek = visibleWeekRead(weekRead, currentUserId, authSession, weekStart);
  const sessions = currentWeek.rows;
  const loading = currentWeek.phase === 'loading';
  const weekLoadError = currentWeek.error;
  const sessionsVerified = currentWeek.phase === 'ready';
  const [queuedMessage, setQueuedMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [fallbackInput, setFallbackInput] = useState<CreatePlannedSessionInput | null>(null);
  const [receiptStatus, setReceiptStatus] = useState<string | null>(null);
  const [verifiedSessionId, setVerifiedSessionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(() => searchParams.get('mode') === 'souple');
  const formTitleRef = useRef<HTMLHeadingElement>(null);

  async function persistDraft(snapshot: PlannedFormDraft, userId: string) {
    const outcome = await saveDraftGuarded(
      {
        id: plannedFormDraftId(userId),
        userId,
        kind: 'planned_session',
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

  function changeDraft(patch: Partial<PlannedFormDraft>) {
    if (createLockRef.current || fallbackInput || draft.potentiallySent) return;
    draftRevisionRef.current += 1;
    editedRef.current = true;
    setDraft((current) => ({
      ...current,
      ...patch,
      // A modified request after an uncertain server response is a new
      // explicit intention, not a replay with a mismatched payload.
      clientRequestId:
        fallbackInput || current.potentiallySent ? crypto.randomUUID() : current.clientRequestId,
      potentiallySent: false,
    }));
    setFallbackInput(null);
    setQueuedMessage(null);
    setReceiptStatus(null);
    setVerifiedSessionId(null);
  }

  useEffect(() => {
    const userId = user?.id;
    activeUserRef.current = userId ?? null;
    finishedRef.current = false;
    editedRef.current = false;
    draftRevisionRef.current += 1;
    setDraftReady(false);
    setLocalConflict(false);
    draftTokenRef.current = null;
    setDraftStatus(null);
    let active = true;
    if (userId) {
      void (async () => {
        try {
          await clearExpiredLocalData();
          const stored = await getDraft(plannedFormDraftId(userId), userId);
          const inspected = inspectLocalDraft(stored, 'planned_session', readPlannedFormDraft);
          if (active && !editedRef.current) draftTokenRef.current = stored?.revisionToken ?? null;
          if (active && !editedRef.current && inspected.status === 'unreadable') {
            setLocalConflict(true);
            setDraftStatus('unavailable');
          }
          if (active && !editedRef.current && inspected.status === 'restored') {
            const restored = inspected.draft;
            setDraft(restored);
            if (restored.potentiallySent) {
              // No implicit RPC replay after refresh, even with the same
              // idempotency key. Offer read-only verification first.
              setFallbackInput(plannedDraftToCreateInput(restored));
            }
            setDraftStatus('restored');
          }
        } catch {
          if (active) {
            // Unknown local state is not evidence of an empty form.
            setLocalConflict(true);
            setDraftStatus('unavailable');
          }
        } finally {
          if (active) setDraftReady(true);
        }
      })();
    }
    return () => {
      active = false;
      if (activeUserRef.current === userId) activeUserRef.current = null;
    };
  }, [user?.id]);

  useEffect(() => {
    if (
      !draftReady ||
      !user?.id ||
      !editedRef.current ||
      finishedRef.current ||
      localConflict ||
      remoteCreatePendingRef.current
    )
      return;
    const userId = user.id;
    let active = true;
    const revision = draftRevisionRef.current;
    setDraftStatus('saving');
    const timer = setTimeout(() => {
      writeQueueRef.current = writeQueueRef.current
        .catch(() => {})
        .then(async () => {
          if (
            finishedRef.current ||
            activeUserRef.current !== userId ||
            revision !== draftRevisionRef.current ||
            remoteCreatePendingRef.current
          )
            return;
          await persistDraft(draft, userId);
        });
      void writeQueueRef.current.then(
        () => {
          if (
            active &&
            !finishedRef.current &&
            revision === draftRevisionRef.current &&
            activeUserRef.current === userId
          )
            setDraftStatus('saved');
        },
        () => {
          if (
            active &&
            !finishedRef.current &&
            revision === draftRevisionRef.current &&
            activeUserRef.current === userId
          )
            setDraftStatus('unavailable');
        },
      );
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [draftReady, draft, user?.id, localConflict]);

  async function persistBeforeCreate(snapshot: PlannedFormDraft, owner: string) {
    const version = draftRevisionRef.current;
    writeQueueRef.current = writeQueueRef.current
      .catch(() => {})
      .then(async () => {
        if (
          activeUserRef.current !== owner ||
          finishedRef.current ||
          draftRevisionRef.current !== version
        )
          return;
        await persistDraft(snapshot, owner);
      });
    await writeQueueRef.current;
    return activeUserRef.current === owner && draftRevisionRef.current === version;
  }

  async function sameSession(owner: string, token: string) {
    if (
      !owner ||
      !token ||
      activeUserRef.current !== owner ||
      !mountedRef.current ||
      currentAuthRef.current?.access_token !== token
    )
      return false;
    try {
      const { data, error: authError } = await supabase.auth.getSession();
      return (
        activeUserRef.current === owner &&
        mountedRef.current &&
        !authError &&
        currentAuthRef.current?.access_token === token &&
        data.session?.user.id === owner &&
        data.session.access_token === token
      );
    } catch {
      return false;
    }
  }

  async function saveDraftNow() {
    if (
      !user?.id ||
      !draftReady ||
      submitting ||
      finishedRef.current ||
      localConflict ||
      createLockRef.current
    )
      return;
    const userId = user.id;
    const revision = draftRevisionRef.current;
    setDraftStatus('saving');
    writeQueueRef.current = writeQueueRef.current
      .catch(() => {})
      .then(async () => {
        if (
          finishedRef.current ||
          activeUserRef.current !== userId ||
          revision !== draftRevisionRef.current
        )
          return;
        await persistDraft(draft, userId);
      });
    try {
      await writeQueueRef.current;
      if (
        activeUserRef.current === userId &&
        !finishedRef.current &&
        revision === draftRevisionRef.current
      )
        setDraftStatus('saved');
    } catch {
      if (activeUserRef.current === userId && revision === draftRevisionRef.current)
        setDraftStatus('unavailable');
    }
  }

  async function finishDraft(userId: string | undefined): Promise<boolean> {
    finishedRef.current = true;
    draftRevisionRef.current += 1;
    await writeQueueRef.current.catch(() => {});
    if (!userId) return false;
    try {
      const result = await removeDraftGuarded(
        plannedFormDraftId(userId),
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

  function resetAfterAcceptance() {
    draftRevisionRef.current += 1;
    finishedRef.current = false;
    editedRef.current = false;
    const currentWeek = draft.weekStart;
    setDraft({
      ...defaultPlannedFormDraft(currentWeek),
      activityTypeId: activities[0]?.id ?? '',
    });
  }

  useEffect(() => {
    const userId = user?.id;
    if (!userId) return;
    let active = true;
    void readCachedActivityCatalog(userId)
      .then((cached) => {
        if (active && cached) setActivities((current) => (current.length ? current : cached));
      })
      .catch(() => {
        // A denied IndexedDB store must not prevent online use.
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    const firstActivity = activities[0];
    if (!firstActivity) return;
    setDraft((current) =>
      current.activityTypeId ? current : { ...current, activityTypeId: firstActivity.id },
    );
  }, [activities]);

  const activityLabels = useMemo(
    () => new Map(activities.map((activity) => [activity.id, activity.label])),
    [activities],
  );
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)),
    [weekStart],
  );

  async function refresh(targetWeek = weekStart) {
    const version = ++refreshRevisionRef.current;
    const owner = currentUserId;
    const startedSession = authSession;
    if (!owner || !startedSession) return;

    const setWeekStatus = (
      phase: WeekReadState['phase'],
      rows: SessionRow[] = [],
      error: string | null = null,
      timezone: string | null = null,
    ) => {
      if (
        !mountedRef.current ||
        version !== refreshRevisionRef.current ||
        activeUserRef.current !== owner
      )
        return;
      setWeekRead({
        ownerId: owner,
        authSession: startedSession,
        weekStart: targetWeek,
        phase,
        rows,
        timezone,
        error,
      });
    };

    const stillOriginalSession = async () => {
      if (
        !mountedRef.current ||
        activeUserRef.current !== owner ||
        version !== refreshRevisionRef.current
      )
        return false;
      try {
        const current = await supabase.auth.getSession();
        return (
          mountedRef.current &&
          version === refreshRevisionRef.current &&
          activeUserRef.current === owner &&
          !current.error &&
          current.data.session?.user.id === owner &&
          current.data.session.access_token === startedSession.access_token
        );
      } catch {
        return false;
      }
    };

    setWeekStatus('loading');
    try {
      if (!(await stillOriginalSession())) {
        setWeekStatus('error', [], 'La session a changé. Réessayez le chargement.');
        return;
      }
      const [activityResult, sessionResult, profileResult] = await Promise.all([
        getSystemAndOwnActivityTypes(supabase),
        getWeekSessions(supabase, targetWeek),
        getMyProfile(supabase),
      ]);
      if (!(await stillOriginalSession())) {
        setWeekStatus('error', [], 'La session a changé. Réessayez le chargement.');
        return;
      }
      if (activityResult.error) {
        if (activities.length === 0) setError(publicErrorMessage(activityResult.error, 'session'));
      } else {
        // The same schema protects the local offline catalog. An HTTP 200
        // with invalid options must not displace a previously valid cache.
        const catalog = cachedActivityCatalogSchema.safeParse(activityResult.data);
        if (!catalog.success) {
          setError('La liste des activités n’a pas pu être vérifiée.');
        } else {
          setActivities(catalog.data);
          void cacheActivityCatalog(owner, catalog.data).catch(() => {});
        }
      }

      if (sessionResult.error || profileResult.error) {
        setWeekStatus(
          'error',
          [],
          publicErrorMessage(sessionResult.error ?? profileResult.error, 'session'),
        );
      } else {
        // SQL uses COALESCE(profiles.timezone, 'Europe/Paris').
        // A null profile has the same server fallback; invalid IANA zones
        // cannot silently shift a spontaneous session to another calendar day.
        const timezone = profileResult.data?.timezone ?? 'Europe/Paris';
        if (
          typeof timezone !== 'string' ||
          !spontaneousSessionDate('2026-01-01T12:00:00Z', timezone)
        ) {
          throw new Error('week_profile_timezone_unconfirmed');
        }
        // RETURNS SETOF sessions. Null is not proof of an empty week.
        const rows = requireWeekSessions(sessionResult.data);
        setWeekStatus('ready', rows, null, timezone);
      }
    } catch (cause) {
      setWeekStatus('error', [], publicErrorMessage(cause, 'session'));
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    void refresh(weekStart);
    return () => {
      mountedRef.current = false;
      refreshRevisionRef.current += 1;
    };
  }, [weekStart, user?.id, authSession]);

  async function discardUnfinishedDraft() {
    if (
      !user?.id ||
      !draftReady ||
      submitting ||
      localConflict ||
      createLockRef.current ||
      fallbackInput ||
      draft.potentiallySent
    )
      return;
    const userId = user.id;
    const token = authSession?.access_token;
    if (
      !token ||
      !window.confirm(
        'Effacer le brouillon de cette séance sur cet appareil ? Cette action est définitive et ne supprime aucune séance déjà enregistrée sur le serveur.',
      )
    )
      return;
    // A native dialog can stay open while another tab rotates Auth.
    if (!(await sameSession(userId, token))) return;
    finishedRef.current = true;
    draftRevisionRef.current += 1;
    setSubmitting(true);
    try {
      await writeQueueRef.current.catch(() => {});
      if (!(await sameSession(userId, token))) return;
      const removed = await removeDraftGuarded(
        plannedFormDraftId(userId),
        userId,
        draftTokenRef.current,
      );
      if (removed === 'conflict') {
        setLocalConflict(true);
        setError('Le brouillon a changé dans un autre onglet. Il n’a pas été effacé.');
        return;
      }
      if (removed !== 'deleted') throw new Error('local_draft_privacy_changed');
      if (!(await sameSession(userId, token))) return;
      draftTokenRef.current = null;
      setFallbackInput(null);
      setQueuedMessage(null);
      setError(null);
      setDraftStatus(null);
      resetAfterAcceptance();
    } catch {
      setLocalConflict(true);
      setDraftStatus('unavailable');
      setError(
        'La suppression locale ne peut pas être vérifiée. Le brouillon reste bloqué jusqu’à une relecture sûre.',
      );
    } finally {
      finishedRef.current = false;
      setSubmitting(false);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !draftReady ||
      submitting ||
      fallbackInput ||
      draft.potentiallySent ||
      localConflict ||
      createLockRef.current
    )
      return;
    if (!user) {
      setError('Reconnectez-vous pour enregistrer cette séance.');
      return;
    }
    if (!activities.some((activity) => activity.id === draft.activityTypeId)) {
      setError('Cette activité n’est plus disponible. Choisissez une autre activité.');
      return;
    }

    const input: CreatePlannedSessionInput = plannedDraftToCreateInput(draft);

    const owner = user.id;
    const token = authSession?.access_token;
    if (!token) {
      setError('Connexion requise pour cette séance.');
      return;
    }
    createLockRef.current = true;
    remoteCreatePendingRef.current = true;
    let markedForDispatch = false;
    setSubmitting(true);
    setError(null);
    setFallbackInput(null);
    try {
      if (!(await sameSession(owner, token))) return;
      // Queue the current edited values before any possible server mutation.
      // Offline submissions also need their latest local snapshot.
      if (!(await persistBeforeCreate(draft, owner))) return;
      if (
        !(await isDraftRevisionCurrent(plannedFormDraftId(owner), owner, draftTokenRef.current))
      ) {
        setLocalConflict(true);
        setError('Le brouillon a changé dans un autre onglet. La séance n’a pas été envoyée.');
        return;
      }
      if (!(await sameSession(owner, token))) return;
      // A previous offline save may have reached the queue before its draft
      // cleanup failed. In that case the queue, not this form, owns the UUID.
      let existingCreation: Awaited<ReturnType<typeof getPendingCreationRequestStatus>>;
      try {
        existingCreation = await getPendingCreationRequestStatus(
          owner,
          'create_planned_session',
          input.clientRequestId ?? draft.clientRequestId,
        );
      } catch {
        setLocalConflict(true);
        setError(
          'Impossible de vérifier la file locale. Aucun nouvel envoi de cette séance n’a été lancé.',
        );
        return;
      }
      if (!(await sameSession(owner, token))) return;
      if (existingCreation !== null) {
        setLocalConflict(true);
        setError(
          'Cette tentative existe déjà dans le suivi de synchronisation. Vérifiez-la avant un nouvel envoi.',
        );
        return;
      }
      if (!navigator.onLine) {
        await queueOfflineMutation(
          supabase,
          { ownerId: owner, accessToken: token },
          { kind: 'create_planned_session', payload: input },
        );
        if (!(await sameSession(owner, token))) return;
        if (!(await finishDraft(owner))) {
          setError(
            'La tentative a été conservée ou acceptée, mais son brouillon local n’a pas pu être nettoyé. Vérifiez la synchronisation et les données locales avant une autre saisie.',
          );
          return;
        }
        setQueuedMessage(
          'Séance conservée sur cet appareil. Elle sera envoyée au retour de la connexion.',
        );
        resetAfterAcceptance();
        return;
      }

      // Durable write-ahead guard: a response lost after dispatch cannot
      // turn this back into an apparently unsent form after a reload.
      const guarded = { ...draft, potentiallySent: true };
      if (!(await persistBeforeCreate(guarded, owner))) return;
      markedForDispatch = true;
      setDraft(guarded);
      if (!(await sameSession(owner, token))) {
        if (activeUserRef.current === owner) setFallbackInput(input);
        return;
      }
      // IndexedDB could have changed in another tab after the write-ahead
      // record was persisted. Do not dispatch a stale request.
      if (
        !(await isDraftRevisionCurrent(plannedFormDraftId(owner), owner, draftTokenRef.current))
      ) {
        setLocalConflict(true);
        setError('Une autre copie du brouillon a changé. Aucun nouvel envoi n’a été lancé.');
        return;
      }
      if (!(await sameSession(owner, token))) return;
      const result = await createPlannedSession(supabase, input);
      if (!(await sameSession(owner, token))) return;
      if (result.error) {
        if (isUncertainNetworkFailure(result.error)) {
          setFallbackInput(input);
        } else {
          // An explicit non-transport rejection means the RPC was not
          // applied. Only a successful local acknowledgement may unlock.
          if (!(await persistBeforeCreate(draft, owner))) {
            setFallbackInput(input);
            setError(
              'Impossible de lever le verrou local après le refus du serveur. Vérifiez la séance avant tout nouvel envoi.',
            );
            return;
          }
          setDraft(draft);
        }
        setError(publicErrorMessage(result.error, 'session'));
        return;
      }

      if (
        !isConfirmedOfflineReplay(
          { kind: 'create_planned_session', payload: input },
          result.data,
          owner,
        )
      ) {
        setFallbackInput(input);
        setError(
          'Le serveur n’a pas confirmé la création de cette séance. Vous pouvez conserver la tentative initiale sur cet appareil.',
        );
        return;
      }

      if (!(await finishDraft(owner))) {
        setError(
          'La tentative a été conservée ou acceptée, mais son brouillon local n’a pas pu être nettoyé. Vérifiez la synchronisation et les données locales avant une autre saisie.',
        );
        return;
      }
      if (!(await sameSession(owner, token))) return;
      setQueuedMessage(null);
      resetAfterAcceptance();
      // La séance apparaît dans la semaine : le formulaire se referme pour la laisser voir.
      setFormOpen(false);
      await refresh(draft.weekStart);
    } catch (cause) {
      if (activeUserRef.current === owner) {
        // A local IndexedDB failure before write-ahead is NOT a server
        // ambiguity. Only an intent durably marked for dispatch can need
        // server reconciliation.
        if (markedForDispatch) setFallbackInput(input);
        setError(publicErrorMessage(cause, 'session'));
      }
    } finally {
      remoteCreatePendingRef.current = false;
      createLockRef.current = false;
      if (activeUserRef.current === owner) setSubmitting(false);
    }
  }

  async function verifyOriginalReceipt() {
    if (!fallbackInput || !user?.id || submitting || localConflict || createLockRef.current) return;
    const owner = user.id;
    const token = authSession?.access_token;
    if (!token) return;
    const original = fallbackInput;
    const requestId = original.clientRequestId;
    if (!requestId) return;
    createLockRef.current = true;
    setSubmitting(true);
    setReceiptStatus(null);
    try {
      if (!(await sameSession(owner, token))) return;
      const result = await findOwnSessionReceipt(supabase, owner, requestId, 'planned');
      if (!(await sameSession(owner, token))) return;
      if (result.error) {
        setReceiptStatus(
          'Impossible de vérifier cette séance sur le serveur. La tentative reste protégée.',
        );
        return;
      }
      const row = confirmedOwnSessionReceipt(result.data, owner, requestId, 'planned');
      if (!row) {
        setReceiptStatus(
          'Cette lecture ne retrouve pas encore la séance. Cela ne confirme pas un échec : aucun nouvel envoi n’a été effectué.',
        );
        return;
      }
      if (!(await finishDraft(owner))) {
        setError(
          'La tentative a été conservée ou acceptée, mais son brouillon local n’a pas pu être nettoyé. Vérifiez la synchronisation et les données locales avant une autre saisie.',
        );
        return;
      }
      if (!(await sameSession(owner, token))) return;
      setFallbackInput(null);
      resetAfterAcceptance();
      setVerifiedSessionId(row.id);
      setQueuedMessage('Séance retrouvée sur le serveur grâce à la requête initiale.');
      await refresh(weekStart);
    } catch {
      if (activeUserRef.current === owner)
        setReceiptStatus('Vérification indisponible. La tentative d’origine reste protégée.');
    } finally {
      createLockRef.current = false;
      if (activeUserRef.current === owner) setSubmitting(false);
    }
  }

  async function saveFailedAttemptLocally() {
    if (!fallbackInput || !user || submitting || localConflict || createLockRef.current) return;
    const owner = user.id;
    const token = authSession?.access_token;
    if (!token) return;
    createLockRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      if (
        !(await isDraftRevisionCurrent(plannedFormDraftId(user.id), user.id, draftTokenRef.current))
      ) {
        setLocalConflict(true);
        setError(
          'Le brouillon a changé dans un autre onglet. Aucun nouvel envoi n’a été placé en file.',
        );
        return;
      }
      if (!(await sameSession(owner, token))) return;
      await saveUncertainSubmissionLocally(
        supabase,
        owner,
        {
          kind: 'create_planned_session',
          payload: fallbackInput,
        },
        token,
      );
      if (!(await sameSession(owner, token))) return;
      if (!(await finishDraft(owner))) {
        setError(
          'La tentative a été conservée ou acceptée, mais son brouillon local n’a pas pu être nettoyé. Vérifiez la synchronisation et les données locales avant une autre saisie.',
        );
        return;
      }
      setFallbackInput(null);
      setQueuedMessage(
        'Tentative conservée sur cet appareil. Vérifiez sa présence sur le serveur dans le suivi de synchronisation : aucun nouvel envoi automatique ne sera effectué.',
      );
      resetAfterAcceptance();
    } catch (cause) {
      if (activeUserRef.current === owner) {
        setError(
          isOfflineMutationIdentityCollision(cause)
            ? 'Une tentative avec cet identifiant existe déjà sur cet appareil. Sa version et son état ont été conservés. Vérifiez le suivi de synchronisation avant toute autre action.'
            : publicErrorMessage(cause, 'session'),
        );
      }
    } finally {
      createLockRef.current = false;
      if (activeUserRef.current === owner) setSubmitting(false);
    }
  }

  function moveWeek(offsetDays: number) {
    const next = addDays(draft.weekStart, offsetDays);
    changeDraft({ weekStart: next, plannedDate: suggestedPlannedDate(next) });
  }

  function chooseCurrentWeek() {
    const currentWeek = toIsoDate(mondayOf(new Date()));
    changeDraft({ weekStart: currentWeek, plannedDate: suggestedPlannedDate(currentWeek) });
  }

  /** Ouvre le formulaire ; depuis un jour vide, la date est déjà la bonne. */
  function openForm(day?: string) {
    if (day)
      changeDraft({
        plannedDate: day,
        ...(draft.precision === 'week' ? { precision: 'date' as const } : {}),
      });
    setFormOpen(true);
    // Après l'affichage : le focus amène l'écran sur le formulaire.
    requestAnimationFrame(() => {
      formTitleRef.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    });
  }

  function closeForm() {
    setFormOpen(false);
    window.scrollTo({ top: 0 });
  }

  const today = toIsoDate(new Date());
  const formLocked = submitting || Boolean(fallbackInput) || Boolean(draft.potentiallySent);
  // Un brouillon récupéré, un conflit, une erreur ou un envoi à vérifier ne se cachent jamais.
  const showForm =
    formOpen ||
    formLocked ||
    localConflict ||
    draftStatus === 'restored' ||
    draftStatus === 'unavailable' ||
    Boolean(error || queuedMessage || verifiedSessionId);

  const toPlace = sessions.filter(
    (session) => session.origin === 'planned' && session.planning_precision === 'week',
  );

  return (
    <section
      className="ak-page ak-week-page"
      data-form={showForm}
      data-full={formOpen}
      aria-labelledby="week-title"
    >
      <h1 id="week-title" className="h1">
        Ma semaine
      </h1>

      <div className="ak-col">
        <nav aria-label="Changer de semaine" className="week-nav">
          <button
            type="button"
            className="week-nav-arrow"
            aria-label="Semaine précédente"
            disabled={formLocked}
            onClick={() => moveWeek(-7)}
          >
            <ChevronLeftIcon size={20} />
          </button>
          <strong className="week-nav-range">
            {dayMonth.format(at(weekStart))} → {dayMonth.format(at(addDays(weekStart, 6)))}
          </strong>
          <button
            type="button"
            className="week-nav-arrow"
            aria-label="Semaine suivante"
            disabled={formLocked}
            onClick={() => moveWeek(7)}
          >
            <ChevronRightIcon size={20} />
          </button>
          {weekStart !== toIsoDate(mondayOf(new Date())) ? (
            <button
              type="button"
              className="quiet"
              disabled={formLocked}
              onClick={chooseCurrentWeek}
            >
              Cette semaine
            </button>
          ) : null}
        </nav>

        <h2 className="sr">Semaine</h2>
        {loading ? <LoadingState label="Chargement de la semaine…" /> : null}
        {!loading && weekLoadError ? (
          <div className="ak-stack">
            <p role="alert">{weekLoadError}</p>
            <p>Impossible de vérifier les séances de cette semaine. Il y en a peut-être.</p>
            <button type="button" className="btn soft" onClick={() => void refresh(weekStart)}>
              Réessayer le chargement de la semaine
            </button>
          </div>
        ) : null}
        {!loading && sessionsVerified && sessions.length === 0 ? (
          <p className="lead">Aucune séance prévue ou réalisée cette semaine.</p>
        ) : null}

        {!loading && sessionsVerified && toPlace.length > 0 ? (
          <section className="ak-block" aria-labelledby="to-place-title">
            <h3 id="to-place-title" className="h3">
              À placer
            </h3>
            <ul className="ak-week">
              {toPlace.map((session) => (
                <li key={session.id} className="ak-week-day">
                  <span className="ak-week-sessions">
                    <Link
                      className="ak-week-session"
                      to={`/seances/${session.id}`}
                      state={FROM_WEEK}
                    >
                      <StatusMark state={sessionMark(session, today).state} />
                      <span>
                        <strong>
                          {activityLabels.get(session.activity_type_id) ?? 'Activité'}
                        </strong>
                        <small>{sessionMark(session, today).label}</small>
                      </span>
                      <ChevronRightIcon size={18} />
                    </Link>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {!loading && sessionsVerified ? (
          <ul className="ak-week" aria-label="Jours de la semaine">
            {days.map((day) => {
              const daySessions = sessions.filter((session) => {
                if (session.planning_precision === 'week') return false;
                if (session.origin === 'planned') return session.planned_date === day;
                return (
                  session.actual_started_at !== null &&
                  currentWeek.timezone !== null &&
                  spontaneousSessionDate(session.actual_started_at, currentWeek.timezone) === day
                );
              });
              return (
                <li key={day} className="ak-week-day" data-today={day === today}>
                  <h3 className="ak-week-date">
                    <span aria-hidden="true">{dayName.format(at(day)).replace('.', '')}</span>
                    <b aria-hidden="true">{at(day).getDate()}</b>
                    <span className="sr">
                      {formatDay(day)}
                      {day === today ? ', aujourd’hui' : ''}
                    </span>
                  </h3>
                  {daySessions.length === 0 ? (
                    day < today ? (
                      <p className="ak-week-none">Aucune séance</p>
                    ) : (
                      <button
                        type="button"
                        className="ak-week-add"
                        disabled={formLocked || localConflict}
                        onClick={() => openForm(day)}
                      >
                        <PlusIcon size={16} />
                        Prévoir<span className="sr"> une séance {formatDay(day)}</span>
                      </button>
                    )
                  ) : (
                    <span className="ak-week-sessions">
                      {daySessions.map((session) => {
                        const mark = sessionMark(session, today);
                        return (
                          <Link
                            key={session.id}
                            className="ak-week-session"
                            to={`/seances/${session.id}`}
                            state={FROM_WEEK}
                          >
                            <StatusMark state={mark.state} />
                            <span>
                              <strong>
                                {activityLabels.get(session.activity_type_id) ?? 'Activité'}
                              </strong>
                              <small>
                                {[
                                  hourLabel(session.planned_time) ||
                                    dayMomentLabel(session.planned_moment),
                                  mark.label,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </small>
                            </span>
                            <ChevronRightIcon size={18} />
                          </Link>
                        );
                      })}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}

        {!loading && sessionsVerified ? <WeekAdjust weekStart={weekStart} /> : null}

        <div className="ak-actions ak-actions-pair">
          {showForm ? null : (
            <button type="button" className="btn now big" onClick={() => openForm()}>
              <PlusIcon size={18} />
              Prévoir une séance
            </button>
          )}
          <Link className="btn soft big" to="/seances/spontanee">
            Ajouter une activité spontanée
          </Link>
        </div>
      </div>

      <form
        className="ak-form ak-card"
        hidden={!showForm}
        onSubmit={onSubmit}
        aria-busy={submitting}
      >
        {formOpen ? (
          <button type="button" className="ak-back" onClick={closeForm}>
            <ChevronLeftIcon size={18} />
            Ma semaine
          </button>
        ) : null}
        <h2 ref={formTitleRef} tabIndex={-1} className="h2">
          Prévoir une séance
        </h2>
        {!draftReady ? <p role="status">Recherche d’un brouillon local…</p> : null}
        {localConflict ? (
          <div>
            <p role="alert">
              Ce brouillon ne peut pas être remplacé en sécurité (modification dans un autre onglet
              ou données locales illisibles). La copie existante reste protégée et les nouveaux
              envois sont bloqués.
            </p>
            <p>
              <Link to="/parametres/donnees">Exporter les données locales</Link> avant toute
              réparation si nécessaire.
            </p>
            <p>
              Conservez les champs visibles si nécessaire avant de charger la version enregistrée
              sur cet appareil.
            </p>
            <button
              type="button"
              disabled={formLocked}
              onClick={() => {
                if (
                  !user?.id ||
                  !window.confirm(
                    'Charger le brouillon le plus récent de cet appareil ? Les champs non sauvegardés ici seront perdus.',
                  )
                )
                  return;
                const userId = user.id;
                draftRevisionRef.current += 1;
                editedRef.current = false;
                void getDraft(plannedFormDraftId(userId), userId)
                  .then((stored) => {
                    if (activeUserRef.current !== userId) return;
                    const inspected = inspectLocalDraft(
                      stored,
                      'planned_session',
                      readPlannedFormDraft,
                    );
                    draftTokenRef.current = stored?.revisionToken ?? null;
                    if (inspected.status === 'restored') {
                      setDraft(inspected.draft);
                      if (inspected.draft.potentiallySent) {
                        setFallbackInput(plannedDraftToCreateInput(inspected.draft));
                      }
                      setLocalConflict(false);
                      setDraftStatus('restored');
                    } else {
                      // Do not dismiss a corruption conflict by clicking reload.
                      setLocalConflict(inspected.status === 'unreadable');
                      setDraftStatus(inspected.status === 'unreadable' ? 'unavailable' : null);
                    }
                  })
                  .catch(() => setDraftStatus('unavailable'));
              }}
            >
              Recharger le brouillon de cet appareil
            </button>
          </div>
        ) : null}
        {draftStatus === 'restored' ? (
          <p role="status">Brouillon de séance récupéré sur cet appareil.</p>
        ) : null}
        {draftStatus === 'unavailable' ? (
          <p role="status">
            Le brouillon local n’a pas pu être enregistré. Évitez de quitter cette page avant
            d’avoir enregistré la séance.
          </p>
        ) : null}
        {!loading && activities.length === 0 ? (
          <p>
            Aucune activité disponible sur cet appareil. Connectez-vous au moins une fois pour
            récupérer votre liste avant une utilisation hors ligne.
          </p>
        ) : null}
        {!navigator.onLine && activities.length > 0 ? (
          <p>
            Activités disponibles depuis cet appareil. La saisie restera locale jusqu’à
            synchronisation.
          </p>
        ) : null}
        {precision === 'week' ? (
          <p>
            Vous pouvez simplement la placer dans cette semaine. Vous choisirez un jour plus tard,
            si vous le souhaitez.
          </p>
        ) : null}
        <div className="ak-pair">
          <label>
            Activité
            <select
              name="activityTypeId"
              required
              value={draft.activityTypeId}
              onChange={(event) => changeDraft({ activityTypeId: event.target.value })}
              disabled={
                submitting ||
                Boolean(fallbackInput) ||
                Boolean(draft.potentiallySent) ||
                activities.length === 0
              }
            >
              {draft.activityTypeId &&
              !activities.some((activity) => activity.id === draft.activityTypeId) ? (
                <option value={draft.activityTypeId}>
                  Activité indisponible — choisissez une autre activité
                </option>
              ) : null}
              {activities.map((activity) => (
                <option key={activity.id} value={activity.id}>
                  {activity.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Précision
            <select
              value={precision}
              disabled={formLocked}
              onChange={(event) =>
                changeDraft({ precision: event.target.value as PlannedFormDraft['precision'] })
              }
            >
              <option value="datetime">Jour et heure</option>
              <option value="date">Jour</option>
              <option value="week">À placer dans la semaine</option>
            </select>
          </label>
          {precision !== 'week' ? (
            <label>
              Date
              <input
                name="plannedDate"
                type="date"
                value={draft.plannedDate}
                onChange={(event) => changeDraft({ plannedDate: event.target.value })}
                disabled={formLocked}
                required
              />
            </label>
          ) : null}
          {precision === 'datetime' ? (
            <label>
              Heure
              <input
                name="plannedTime"
                type="time"
                value={draft.plannedTime}
                onChange={(event) => changeDraft({ plannedTime: event.target.value })}
                disabled={formLocked}
                required
              />
            </label>
          ) : null}
          {precision === 'date' ? (
            <label>
              Moment (facultatif)
              <select
                value={draft.plannedMoment ?? ''}
                disabled={formLocked}
                onChange={(event) =>
                  changeDraft({ plannedMoment: event.target.value as DayMoment | '' })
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
          <label>
            Durée prévue (min)
            <input
              name="duration"
              type="number"
              min={1}
              max={10080}
              value={draft.duration}
              onChange={(event) => changeDraft({ duration: event.target.value })}
              disabled={formLocked}
            />
          </label>
          <DistanceField
            label="Distance prévue"
            activityLabel={activities.find((a) => a.id === draft.activityTypeId)?.label}
            id="planned-distance"
            name="distance"
            value={draft.distance}
            onChange={(distance) => changeDraft({ distance })}
            disabled={formLocked}
          />
        </div>
        <label>
          Mon Plan B, si ce n’est pas possible (facultatif)
          <input
            name="planB"
            maxLength={200}
            autoComplete="off"
            placeholder="Ex. : 20 min à la maison"
            value={draft.planB ?? ''}
            onChange={(event) => changeDraft({ planB: event.target.value })}
            disabled={formLocked}
          />
        </label>
        <label>
          Note d’intention
          <textarea
            name="intentionNote"
            rows={2}
            maxLength={500}
            value={draft.intentionNote}
            onChange={(event) => changeDraft({ intentionNote: event.target.value })}
            disabled={formLocked}
          />
        </label>
        {queuedMessage ? <p role="status">{queuedMessage}</p> : null}
        {verifiedSessionId ? (
          <p>
            <Link to={`/seances/${verifiedSessionId}`}>Voir la séance confirmée</Link>
          </p>
        ) : null}
        {fallbackInput ? (
          <div>
            <p role="status">
              Cette tentative est protégée : pour éviter un doublon, conservez-la localement avant
              de préparer une autre séance.
            </p>
            <p>
              Cette séance n’a pas été confirmée par le serveur. Pour éviter une nouvelle création
              involontaire, vous pouvez conserver la tentative d’origine sur cet appareil, avec son
              identifiant initial.
            </p>
            {receiptStatus ? <p role="status">{receiptStatus}</p> : null}
            <button
              type="button"
              disabled={submitting || localConflict}
              onClick={() => void verifyOriginalReceipt()}
            >
              Vérifier sur le serveur, sans nouvel envoi
            </button>{' '}
            <button
              type="button"
              disabled={submitting || localConflict}
              onClick={() => void saveFailedAttemptLocally()}
            >
              Conserver cette tentative sur cet appareil
            </button>
          </div>
        ) : null}
        {error ? <p role="alert">{error}</p> : null}
        <button
          type="submit"
          className="btn now big"
          disabled={
            !draftReady ||
            submitting ||
            Boolean(fallbackInput) ||
            localConflict ||
            activities.length === 0 ||
            !activities.some((a) => a.id === draft.activityTypeId)
          }
        >
          {submitting ? 'Ajout…' : 'Ajouter'}
        </button>
        <div className="ak-quiet">
          <button
            type="button"
            className="link"
            disabled={
              !draftReady ||
              submitting ||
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
              !draftReady ||
              submitting ||
              localConflict ||
              Boolean(fallbackInput) ||
              Boolean(draft.potentiallySent)
            }
            onClick={() => void discardUnfinishedDraft()}
          >
            Effacer le brouillon de séance
          </button>
        </div>
        {draftStatus === 'saving' ? <p role="status">Enregistrement du brouillon local…</p> : null}
        {draftStatus === 'saved' ? (
          <p role="status">Brouillon de séance enregistré sur cet appareil.</p>
        ) : null}
        <p className="ak-fine">
          Le brouillon reste sur cet appareil sept jours au plus, jusqu’à enregistrement ou
          déconnexion.
        </p>
      </form>
    </section>
  );
}
