import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { createPlannedSession, getSystemAndOwnActivityTypes, getWeekSessions } from '@myrte/database';
import type { CreatePlannedSessionInput } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { useAuth } from '../auth/AuthProvider';
import { queueOfflineMutation } from '../offline/mutations';
import { cacheActivityCatalog, readCachedActivityCatalog } from '../offline/activity-catalog';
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
  const formRef = useRef<HTMLFormElement | null>(null);
  const [searchParams] = useSearchParams();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [weekStart, setWeekStart] = useState(() => toIsoDate(mondayOf(new Date())));
  const [precision, setPrecision] = useState<'datetime' | 'date' | 'week'>(
    () => searchParams.get('mode') === 'souple' ? 'week' : 'datetime',
  );
  const [clientRequestId, setClientRequestId] = useState(() => crypto.randomUUID());
  const [loading, setLoading] = useState(true);
  const [queuedMessage, setQueuedMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [fallbackInput, setFallbackInput] = useState<CreatePlannedSessionInput | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  const activityLabels = useMemo(() => new Map(activities.map((activity) => [activity.id, activity.label])), [activities]);
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)), [weekStart]);

  async function refresh(targetWeek = weekStart) {
    setLoading(true);
    setError(null);
    try {
      const [activityResult, sessionResult] = await Promise.all([
        getSystemAndOwnActivityTypes(supabase),
        getWeekSessions(supabase, targetWeek),
      ]);
      if (activityResult.error) setError(publicErrorMessage(activityResult.error, 'session'));
      else {
        const available = (activityResult.data ?? []) as Activity[];
        setActivities(available);
        if (user?.id) void cacheActivityCatalog(user.id, available).catch(() => {});
      }
      if (sessionResult.error) setError(publicErrorMessage(sessionResult.error, 'session'));
      else setSessions((sessionResult.data ?? []) as SessionRow[]);
    } catch (cause) {
      setError(publicErrorMessage(cause, 'session'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(weekStart); }, [weekStart]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || fallbackInput) return;

    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const date = String(form.get('plannedDate') ?? '') || undefined;
    const time = String(form.get('plannedTime') ?? '') || undefined;
    const input: CreatePlannedSessionInput = {
      activityTypeId: String(form.get('activityTypeId')),
      clientRequestId,
      planningPrecision: precision,
      plannedDate: precision === 'week' ? undefined : date,
      plannedTime: precision === 'datetime' ? time : undefined,
      plannedWeekStart: precision === 'week' ? weekStart : undefined,
      plannedDurationMinutes: form.get('duration') ? Number(form.get('duration')) : undefined,
      plannedDistanceMeters: form.get('distance') ? Number(form.get('distance')) : undefined,
      intentionNote: String(form.get('intentionNote') ?? '') || undefined,
    };

    setSubmitting(true);
    setError(null);
    setFallbackInput(null);

    try {
      if (!navigator.onLine) {
        if (!user) {
          setError('Connexion requise pour conserver cette saisie hors ligne.');
          return;
        }

        await queueOfflineMutation(user.id, { kind: 'create_planned_session', payload: input });
        setQueuedMessage('Séance conservée sur cet appareil. Elle sera envoyée au retour de la connexion.');
        formElement.reset();
        setPrecision('datetime');
        setClientRequestId(crypto.randomUUID());
        return;
      }

      const result = await createPlannedSession(supabase, input);
      if (result.error) {
        if (isUncertainNetworkFailure(result.error)) setFallbackInput(input);
        setError(publicErrorMessage(result.error, 'session'));
        return;
      }

      const created = Array.isArray(result.data) ? result.data[0] : result.data;
      if (!created || typeof created.id !== 'string') {
        setFallbackInput(input);
        setError('Le serveur n’a pas confirmé la création de cette séance. Vous pouvez conserver la tentative initiale sur cet appareil.');
        return;
      }
      setQueuedMessage(null);
      formElement.reset();
      setPrecision('datetime');
      setClientRequestId(crypto.randomUUID());
      await refresh(weekStart);
    } catch (cause) {
      if (isUncertainNetworkFailure(cause)) setFallbackInput(input);
      setError(publicErrorMessage(cause, 'session'));
    } finally {
      setSubmitting(false);
    }
  }

  async function saveFailedAttemptLocally() {
    if (!fallbackInput || !user || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await saveUncertainSubmissionLocally(supabase, user.id, {
        kind: 'create_planned_session',
        payload: fallbackInput,
      });
      setFallbackInput(null);
      setQueuedMessage('Séance conservée sur cet appareil. Elle sera envoyée au retour de la connexion.');
      formRef.current?.reset();
      setPrecision('datetime');
      setClientRequestId(crypto.randomUUID());
    } catch (cause) {
      setError(publicErrorMessage(cause, 'session'));
    } finally {
      setSubmitting(false);
    }
  }

  function moveWeek(offsetDays: number) {
    setFallbackInput(null);
    setWeekStart((current) => addDays(current, offsetDays));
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
        <button type="button" onClick={() => setWeekStart(toIsoDate(mondayOf(new Date())))}>Cette semaine</button>
      </nav>

      <form ref={formRef} onSubmit={onSubmit} onChange={() => setFallbackInput(null)} aria-busy={submitting}>
        <h2>Prévoir une séance</h2>
        {!loading && activities.length === 0 ? <p>Aucune activité disponible sur cet appareil. Connectez-vous au moins une fois pour récupérer votre liste avant une utilisation hors ligne.</p> : null}
        {!navigator.onLine && activities.length > 0 ? <p>Activités disponibles depuis cet appareil. La saisie restera locale jusqu’à synchronisation.</p> : null}
        {precision === 'week' ? <p>Vous pouvez simplement la placer dans cette semaine. Vous choisirez un jour plus tard, si vous le souhaitez.</p> : null}
        <p><label>Activité <select name="activityTypeId" required disabled={activities.length === 0}>{activities.map((activity) => <option key={activity.id} value={activity.id}>{activity.label}</option>)}</select></label></p>
        <p><label>Précision <select value={precision} onChange={(event) => setPrecision(event.target.value as typeof precision)}>
          <option value="datetime">Jour et heure</option>
          <option value="date">Jour</option>
          <option value="week">À placer dans la semaine</option>
        </select></label></p>
        {precision !== 'week' ? <p><label>Date <input key={weekStart} name="plannedDate" type="date" defaultValue={weekStart} required /></label></p> : <p>Cette séance restera à placer dans la semaine affichée.</p>}
        {precision === 'datetime' ? <p><label>Heure <input name="plannedTime" type="time" required /></label></p> : null}
        <p><label>Durée prévue (min) <input name="duration" type="number" min={1} max={10080} /></label></p>
        <p><label>Distance prévue (m) <input name="distance" type="number" min={1} max={10000000} /></label></p>
        <p><label>Note d’intention <textarea name="intentionNote" rows={2} maxLength={500} /></label></p>
        {queuedMessage ? <p role="status">{queuedMessage}</p> : null}
        {fallbackInput ? <div>
          <p>Cette séance n’a pas été confirmée par le serveur. Pour éviter une nouvelle création involontaire, vous pouvez conserver la tentative d’origine sur cet appareil, avec son identifiant initial.</p>
          <button type="button" disabled={submitting} onClick={() => void saveFailedAttemptLocally()}>
            Conserver cette tentative sur cet appareil
          </button>
        </div> : null}
        {error ? <p role="alert">{error}</p> : null}
        <button type="submit" disabled={submitting || Boolean(fallbackInput) || activities.length === 0}>{submitting ? 'Ajout…' : 'Ajouter'}</button>
      </form>

      <h2>Semaine</h2>
      {loading ? <p role="status">Chargement de la semaine…</p> : null}
      {!loading && sessions.length === 0 ? <p>Aucune séance prévue ou réalisée cette semaine.</p> : null}

      {!loading && toPlace.length > 0 ? <section aria-labelledby="to-place-title">
        <h3 id="to-place-title">À placer</h3>
        <ul>{toPlace.map((session) => <li key={session.id}>
          <Link to={`/seances/${session.id}`}>{activityLabels.get(session.activity_type_id) ?? 'Activité'} — {sessionStatus(session)}</Link>
        </li>)}</ul>
      </section> : null}

      {!loading ? days.map((day) => {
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
