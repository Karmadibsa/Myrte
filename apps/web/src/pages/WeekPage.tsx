import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { createPlannedSession, getSystemAndOwnActivityTypes, getWeekSessions } from '@myrte/database';
import type { CreatePlannedSessionInput } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { confirmedRpcRow } from '../lib/rpc-confirmation';
import { useAuth } from '../auth/AuthProvider';
import { queueOfflineMutation } from '../offline/mutations';
import { cacheActivityCatalog, readCachedActivityCatalog } from '../offline/activity-catalog';
import { clearExpiredLocalData, getDraft, isDraftRevisionCurrent, removeDraftGuarded, saveDraftGuarded } from '../offline/drafts';
import { defaultPlannedFormDraft, plannedFormDraftId, readPlannedFormDraft, type PlannedFormDraft } from '../offline/planned-form-draft';
import { isUncertainNetworkFailure, saveUncertainSubmissionLocally } from '../offline/network-fallback';

type Activity = { id: string; label: string };
type SessionRow = {
  id: string;
  activity_type_id: string;
  origin: 'planned' | 'spontaneous';
  planning_precision: 'datetime' | 'date' | 'week' | null;
  planned_date: string | null;
  planned_time: string | null;
  planned_week_start: string | null;
  actual_started_at: string | null;
  result_status: string | null;
  current_planning_state: string | null;
  created_at: string;
};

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
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
    .format(new Date(`${isoDate}T12:00:00`));
}

function sessionStatus(session: SessionRow) {
  if (session.result_status === 'completed_as_planned') return 'Réalisée comme prévu';
  if (session.result_status === 'completed_adapted') return 'Réalisée avec adaptation';
  if (session.result_status === 'completed_spontaneous') return 'Spontanée';
  if (session.result_status === 'cancelled') return 'Annulée';
  if (session.planning_precision === 'week') return 'À placer';

  const now = new Date();
  if (session.planned_date) {
    const endOfPlannedDay = new Date(`${session.planned_date}T23:59:59`);
    if (endOfPlannedDay < now) return 'À renseigner';
  }
  return 'Prévue';
}

export function WeekPage() {
  const { user } = useAuth();
  // A new Auth identity must never inherit the previous person's week or
  // locally restored draft for even one render.
  return <AccountWeekPage key={user?.id ?? 'signed-out'} />;
}

function AccountWeekPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialWeek = toIsoDate(mondayOf(new Date()));
  const [draft, setDraft] = useState<PlannedFormDraft>(() =>
    defaultPlannedFormDraft(initialWeek, searchParams.get('mode') === 'souple' ? 'week' : 'datetime'));
  const weekStart = draft.weekStart;
  const precision = draft.precision;
  const [draftReady, setDraftReady] = useState(false);
  const [localConflict, setLocalConflict] = useState(false);
  const [draftStatus, setDraftStatus] = useState<'restored' | 'saving' | 'saved' | 'unavailable' | null>(null);
  const editedRef = useRef(false);
  const draftRevisionRef = useRef(0);
  const finishedRef = useRef(false);
  const activeUserRef = useRef<string | null>(user?.id ?? null);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const draftTokenRef = useRef<string | null>(null);
  const refreshRevisionRef = useRef(0);
  const mountedRef = useRef(true);
  const createLockRef = useRef(false);
  const currentUserId = user?.id ?? null;
  const [activities, setActivities] = useState<Activity[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [weekLoadError, setWeekLoadError] = useState<string | null>(null);
  const [sessionsVerified, setSessionsVerified] = useState(false);
  const [queuedMessage, setQueuedMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [fallbackInput, setFallbackInput] = useState<CreatePlannedSessionInput | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function persistDraft(snapshot: PlannedFormDraft, userId: string) {
    const outcome = await saveDraftGuarded({
      id: plannedFormDraftId(userId), userId, kind: 'planned_session', payload: snapshot,
    }, draftTokenRef.current);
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
    draftRevisionRef.current += 1;
    editedRef.current = true;
    setDraft((current) => ({
      ...current,
      ...patch,
      // A modified request after an uncertain server response is a new
      // explicit intention, not a replay with a mismatched payload.
      clientRequestId: fallbackInput ? crypto.randomUUID() : current.clientRequestId,
    }));
    setFallbackInput(null);
    setQueuedMessage(null);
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
          const restored = readPlannedFormDraft(stored?.kind === 'planned_session' ? stored.payload : null);
          if (active && !editedRef.current) draftTokenRef.current = stored?.revisionToken ?? null;
          if (active && !editedRef.current && restored) {
            setDraft(restored);
            setDraftStatus('restored');
          }
        } catch {
          if (active) setDraftStatus('unavailable');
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
    if (!draftReady || !user?.id || !editedRef.current || finishedRef.current || localConflict) return;
    const userId = user.id;
    let active = true;
    const revision = draftRevisionRef.current;
    setDraftStatus('saving');
    const timer = setTimeout(() => {
      writeQueueRef.current = writeQueueRef.current.catch(() => {}).then(async () => {
        if (finishedRef.current || activeUserRef.current !== userId || revision !== draftRevisionRef.current) return;
        await persistDraft(draft, userId);
      });
      void writeQueueRef.current.then(
        () => { if (active && !finishedRef.current && revision === draftRevisionRef.current && activeUserRef.current === userId) setDraftStatus('saved'); },
        () => { if (active && !finishedRef.current && revision === draftRevisionRef.current && activeUserRef.current === userId) setDraftStatus('unavailable'); },
      );
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [draftReady, draft, user?.id, localConflict]);

  async function saveDraftNow() {
    if (!user?.id || !draftReady || submitting || finishedRef.current || localConflict) return;
    const userId = user.id;
    const revision = draftRevisionRef.current;
    setDraftStatus('saving');
    writeQueueRef.current = writeQueueRef.current.catch(() => {}).then(async () => {
      if (finishedRef.current || activeUserRef.current !== userId || revision !== draftRevisionRef.current) return;
      await persistDraft(draft, userId);
    });
    try {
      await writeQueueRef.current;
      if (activeUserRef.current === userId && !finishedRef.current && revision === draftRevisionRef.current) setDraftStatus('saved');
    } catch {
      if (activeUserRef.current === userId && revision === draftRevisionRef.current) setDraftStatus('unavailable');
    }
  }

  async function finishDraft(userId: string | undefined) {
    finishedRef.current = true;
    draftRevisionRef.current += 1;
    await writeQueueRef.current.catch(() => {});
    if (!userId) return;
    try {
      const result = await removeDraftGuarded(plannedFormDraftId(userId), userId, draftTokenRef.current);
      if (result === 'conflict') {
        setLocalConflict(true);
        setDraftStatus('unavailable');
        return;
      }
      if (result !== 'deleted') throw new Error('local_draft_privacy_changed');
      draftTokenRef.current = null;
      setDraftStatus(null);
    } catch {
      setDraftStatus('unavailable');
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
    void readCachedActivityCatalog(userId).then((cached) => {
      if (active && cached) setActivities((current) => current.length ? current : cached);
    }).catch(() => {
      // A denied IndexedDB store must not prevent online use.
    });
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    if (activities.length === 0) return;
    setDraft((current) => current.activityTypeId
      ? current
      : { ...current, activityTypeId: activities[0].id });
  }, [activities]);

  const activityLabels = useMemo(() => new Map(activities.map((activity) => [activity.id, activity.label])), [activities]);
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)), [weekStart]);

  async function refresh(targetWeek = weekStart) {
    const version = ++refreshRevisionRef.current;
    const owner = currentUserId;
    if (!owner) return;
    setLoading(true);
    setWeekLoadError(null);
    setSessionsVerified(false);
    try {
      const [activityResult, sessionResult] = await Promise.all([
        getSystemAndOwnActivityTypes(supabase),
        getWeekSessions(supabase, targetWeek),
      ]);
      if (!mountedRef.current || version !== refreshRevisionRef.current
        || activeUserRef.current !== owner) return;

      if (activityResult.error) {
        if (activities.length === 0) setError(publicErrorMessage(activityResult.error, 'session'));
      } else {
        const available = (activityResult.data ?? []) as Activity[];
        setActivities(available);
        if (user?.id) void cacheActivityCatalog(user.id, available).catch(() => {});
      }

      if (sessionResult.error) {
        setSessions([]);
        setWeekLoadError(publicErrorMessage(sessionResult.error, 'session'));
      } else {
        setSessions((sessionResult.data ?? []) as SessionRow[]);
        setSessionsVerified(true);
      }
    } catch (cause) {
      if (mountedRef.current && version === refreshRevisionRef.current
        && activeUserRef.current === owner) {
        setSessions([]);
        setWeekLoadError(publicErrorMessage(cause, 'session'));
      }
    } finally {
      if (mountedRef.current && version === refreshRevisionRef.current
        && activeUserRef.current === owner) setLoading(false);
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    void refresh(weekStart);
    return () => {
      mountedRef.current = false;
      refreshRevisionRef.current += 1;
    };
  }, [weekStart, user?.id]);

  async function discardUnfinishedDraft() {
    if (!user?.id || !draftReady || submitting || localConflict) return;
    if (!window.confirm('Effacer le brouillon de cette séance sur cet appareil ? Cette action est définitive et ne supprime aucune séance déjà enregistrée sur le serveur.')) return;

    const userId = user.id;
    finishedRef.current = true;
    draftRevisionRef.current += 1;
    setSubmitting(true);
    try {
      await writeQueueRef.current.catch(() => {});
      if (activeUserRef.current !== userId) return;
      const removed = await removeDraftGuarded(plannedFormDraftId(userId), userId, draftTokenRef.current);
      if (removed === 'conflict') {
        setLocalConflict(true);
        setError('Le brouillon a changé dans un autre onglet. Il n’a pas été effacé.');
        return;
      }
      if (removed !== 'deleted') throw new Error('local_draft_privacy_changed');
      draftTokenRef.current = null;
      setFallbackInput(null);
      setQueuedMessage(null);
      setError(null);
      setDraftStatus(null);
      resetAfterAcceptance();
    } catch {
      setDraftStatus('unavailable');
      setError('Impossible d’effacer le brouillon local. Vous pouvez réessayer sans perdre la saisie.');
    } finally {
      finishedRef.current = false;
      setSubmitting(false);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draftReady || submitting || fallbackInput || localConflict) return;
    if (!user) {
      setError('Reconnectez-vous pour enregistrer cette séance.');
      return;
    }
    if (!activities.some((activity) => activity.id === draft.activityTypeId)) {
      setError('Cette activité n’est plus disponible. Choisissez une autre activité.');
      return;
    }

    const input: CreatePlannedSessionInput = {
      activityTypeId: draft.activityTypeId,
      clientRequestId: draft.clientRequestId,
      planningPrecision: draft.precision,
      plannedDate: draft.precision === 'week' ? undefined : draft.plannedDate,
      plannedTime: draft.precision === 'datetime' ? draft.plannedTime : undefined,
      plannedWeekStart: draft.precision === 'week' ? draft.weekStart : undefined,
      plannedDurationMinutes: draft.duration === '' ? undefined : Number(draft.duration),
      plannedDistanceMeters: draft.distance === '' ? undefined : Number(draft.distance),
      intentionNote: draft.intentionNote || undefined,
    };

    setSubmitting(true);
    setError(null);
    setFallbackInput(null);
    try {
      if (!(await isDraftRevisionCurrent(plannedFormDraftId(user.id), user.id, draftTokenRef.current))) {
        setLocalConflict(true);
        setError('Le brouillon a changé dans un autre onglet. La séance n’a pas été envoyée.');
        return;
      }
      if (!navigator.onLine) {
        await queueOfflineMutation(user.id, { kind: 'create_planned_session', payload: input });
        await finishDraft(user.id);
        setQueuedMessage('Séance conservée sur cet appareil. Elle sera envoyée au retour de la connexion.');
        resetAfterAcceptance();
        return;
      }

      const result = await createPlannedSession(supabase, input);
      if (result.error) {
        if (isUncertainNetworkFailure(result.error)) setFallbackInput(input);
        setError(publicErrorMessage(result.error, 'session'));
        return;
      }

      if (!confirmedRpcRow(result.data)) {
        setFallbackInput(input);
        setError('Le serveur n’a pas confirmé la création de cette séance. Vous pouvez conserver la tentative initiale sur cet appareil.');
        return;
      }

      await finishDraft(user.id);
      setQueuedMessage(null);
      resetAfterAcceptance();
      await refresh(draft.weekStart);
    } catch (cause) {
      if (isUncertainNetworkFailure(cause)) setFallbackInput(input);
      setError(publicErrorMessage(cause, 'session'));
    } finally {
      setSubmitting(false);
    }
  }

  async function saveFailedAttemptLocally() {
    if (!fallbackInput || !user || submitting || localConflict) return;
    setSubmitting(true);
    setError(null);
    try {
      if (!(await isDraftRevisionCurrent(plannedFormDraftId(user.id), user.id, draftTokenRef.current))) {
        setLocalConflict(true);
        setError('Le brouillon a changé dans un autre onglet. Aucun nouvel envoi n’a été placé en file.');
        return;
      }
      await saveUncertainSubmissionLocally(supabase, user.id, {
        kind: 'create_planned_session', payload: fallbackInput,
      });
      await finishDraft(user.id);
      setFallbackInput(null);
      setQueuedMessage('Tentative conservée sur cet appareil. Vérifiez sa présence sur le serveur dans le suivi de synchronisation : aucun nouvel envoi automatique ne sera effectué.');
      resetAfterAcceptance();
    } catch (cause) {
      setError(publicErrorMessage(cause, 'session'));
    } finally {
      setSubmitting(false);
    }
  }

  function moveWeek(offsetDays: number) {
    changeDraft({
      weekStart: addDays(draft.weekStart, offsetDays),
      plannedDate: addDays(draft.weekStart, offsetDays),
    });
  }

  function chooseCurrentWeek() {
    const currentWeek = toIsoDate(mondayOf(new Date()));
    changeDraft({ weekStart: currentWeek, plannedDate: currentWeek });
  }


  const toPlace = sessions.filter((session) => session.origin === 'planned' && session.planning_precision === 'week');

  return (
    <section aria-labelledby="week-title">
      <h1 id="week-title">Ma semaine</h1>
      <p><Link to="/seances/spontanee">Ajouter une activité spontanée</Link></p>

      <nav aria-label="Changer de semaine">
        <button type="button" onClick={() => moveWeek(-7)}>Semaine précédente</button>{' '}
        <strong>{formatDay(weekStart)} → {formatDay(addDays(weekStart, 6))}</strong>{' '}
        <button type="button" onClick={() => moveWeek(7)}>Semaine suivante</button>{' '}
        <button type="button" onClick={chooseCurrentWeek}>Cette semaine</button>
      </nav>

      <form onSubmit={onSubmit} aria-busy={submitting}>
        <h2>Prévoir une séance</h2>
        <p>Votre formulaire est conservé localement sur cet appareil pendant au maximum sept jours, jusqu'à enregistrement ou déconnexion.</p>
        {!draftReady ? <p role="status">Recherche d’un brouillon local…</p> : null}
        {localConflict ? <div>
          <p role="alert">Ce brouillon de séance a été modifié dans un autre onglet. Myrte protège la copie récente et bloque les nouveaux envois depuis cette page.</p>
          <p>Conservez les champs visibles si nécessaire avant de charger la version enregistrée sur cet appareil.</p>
          <button type="button" disabled={submitting} onClick={() => {
            if (!user?.id || !window.confirm('Charger le brouillon le plus récent de cet appareil ? Les champs non sauvegardés ici seront perdus.')) return;
            const userId = user.id;
            draftRevisionRef.current += 1;
            editedRef.current = false;
            void getDraft(plannedFormDraftId(userId), userId).then((stored) => {
              if (activeUserRef.current !== userId) return;
              const restored = readPlannedFormDraft(stored?.kind === 'planned_session' ? stored.payload : null);
              draftTokenRef.current = stored?.revisionToken ?? null;
              if (restored) setDraft(restored);
              setLocalConflict(false);
              setDraftStatus(restored ? 'restored' : null);
            }).catch(() => setDraftStatus('unavailable'));
          }}>Recharger le brouillon de cet appareil</button>
        </div> : null}
        {draftStatus === 'restored' ? <p role="status">Brouillon de séance récupéré sur cet appareil.</p> : null}
        {draftStatus === 'saving' ? <p role="status">Enregistrement du brouillon local…</p> : null}
        {draftStatus === 'saved' ? <p role="status">Brouillon de séance enregistré sur cet appareil.</p> : null}
        {draftStatus === 'unavailable' ? <p role="status">Le brouillon local n’a pas pu être enregistré. Évitez de quitter cette page avant d’avoir enregistré la séance.</p> : null}
        {!loading && activities.length === 0 ? <p>Aucune activité disponible sur cet appareil. Connectez-vous au moins une fois pour récupérer votre liste avant une utilisation hors ligne.</p> : null}
        {!navigator.onLine && activities.length > 0 ? <p>Activités disponibles depuis cet appareil. La saisie restera locale jusqu’à synchronisation.</p> : null}
        {precision === 'week' ? <p>Vous pouvez simplement la placer dans cette semaine. Vous choisirez un jour plus tard, si vous le souhaitez.</p> : null}
        <p><label>Activité <select name="activityTypeId" required value={draft.activityTypeId}
          onChange={(event) => changeDraft({ activityTypeId: event.target.value })}
          disabled={submitting || activities.length === 0}>{draft.activityTypeId && !activities.some((activity) => activity.id === draft.activityTypeId) ? <option value={draft.activityTypeId}>Activité indisponible — choisissez une autre activité</option> : null}
          {activities.map((activity) => <option key={activity.id} value={activity.id}>{activity.label}</option>)}</select></label></p>
        <p><label>Précision <select value={precision} disabled={submitting} onChange={(event) => changeDraft({ precision: event.target.value as PlannedFormDraft['precision'] })}>
          <option value="datetime">Jour et heure</option>
          <option value="date">Jour</option>
          <option value="week">À placer dans la semaine</option>
        </select></label></p>
        {precision !== 'week' ? <p><label>Date <input name="plannedDate" type="date" value={draft.plannedDate} onChange={(event) => changeDraft({ plannedDate: event.target.value })} disabled={submitting} required /></label></p> : <p>Cette séance restera à placer dans la semaine affichée.</p>}
        {precision === 'datetime' ? <p><label>Heure <input name="plannedTime" type="time" value={draft.plannedTime} onChange={(event) => changeDraft({ plannedTime: event.target.value })} disabled={submitting} required /></label></p> : null}
        <p><label>Durée prévue (min) <input name="duration" type="number" min={1} max={10080} value={draft.duration} onChange={(event) => changeDraft({ duration: event.target.value })} disabled={submitting} /></label></p>
        <p><label>Distance prévue (m) <input name="distance" type="number" min={1} max={10000000} value={draft.distance} onChange={(event) => changeDraft({ distance: event.target.value })} disabled={submitting} /></label></p>
        <p><label>Note d’intention <textarea name="intentionNote" rows={2} maxLength={500} value={draft.intentionNote} onChange={(event) => changeDraft({ intentionNote: event.target.value })} disabled={submitting} /></label></p>
        {queuedMessage ? <p role="status">{queuedMessage}</p> : null}
        {fallbackInput ? <div>
          <p>Cette séance n’a pas été confirmée par le serveur. Pour éviter une nouvelle création involontaire, vous pouvez conserver la tentative d’origine sur cet appareil, avec son identifiant initial.</p>
          <button type="button" disabled={submitting} onClick={() => void saveFailedAttemptLocally()}>
            Conserver cette tentative sur cet appareil
          </button>
        </div> : null}
        {error ? <p role="alert">{error}</p> : null}
        <button type="submit" disabled={!draftReady || submitting || Boolean(fallbackInput) || localConflict || activities.length === 0 || !activities.some((a) => a.id === draft.activityTypeId)}>{submitting ? 'Ajout…' : 'Ajouter'}</button>
        {' '}
        <button type="button" disabled={!draftReady || submitting || localConflict} onClick={() => void saveDraftNow()}>Enregistrer le brouillon maintenant</button>
        {' '}
        <button type="button" disabled={!draftReady || submitting || localConflict} onClick={() => void discardUnfinishedDraft()}>Effacer le brouillon de séance</button>
      </form>

      <h2>Semaine</h2>
      {loading ? <p role="status">Chargement de la semaine…</p> : null}
      {!loading && weekLoadError ? <div>
        <p role="alert">{weekLoadError}</p>
        <p>Impossible de vérifier les séances de cette semaine. Cela ne signifie pas qu'il n'y en a aucune.</p>
        <button type="button" onClick={() => void refresh(weekStart)}>
          Réessayer le chargement de la semaine
        </button>
      </div> : null}
      {!loading && sessionsVerified && sessions.length === 0
        ? <p>Aucune séance prévue ou réalisée cette semaine.</p> : null}

      {!loading && sessionsVerified && toPlace.length > 0 ? <section aria-labelledby="to-place-title">
        <h3 id="to-place-title">À placer</h3>
        <ul>{toPlace.map((session) => <li key={session.id}>
          <Link to={`/seances/${session.id}`}>{activityLabels.get(session.activity_type_id) ?? 'Activité'} — {sessionStatus(session)}</Link>
        </li>)}</ul>
      </section> : null}

      {!loading && sessionsVerified ? days.map((day) => {
        const daySessions = sessions.filter((session) => {
          if (session.planning_precision === 'week') return false;
          if (session.origin === 'planned') return session.planned_date === day;
          return session.actual_started_at?.slice(0, 10) === day;
        });
        return <section key={day} aria-labelledby={`day-${day}`}>
          <h3 id={`day-${day}`}>{formatDay(day)}</h3>
          {daySessions.length === 0 ? <p>Aucune séance.</p> : <ul>{daySessions.map((session) => <li key={session.id}>
            <Link to={`/seances/${session.id}`}>
              {activityLabels.get(session.activity_type_id) ?? 'Activité'}
              {session.planned_time ? ` à ${session.planned_time.slice(0, 5)}` : ''}
              {' — '}{sessionStatus(session)}
            </Link>
          </li>)}</ul>}
        </section>;
      }) : null}
    </section>
  );
}
