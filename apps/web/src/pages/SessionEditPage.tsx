import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import {
  deletePlannedSession,
  getReasonCatalog,
  getSession,
  getSystemAndOwnActivityTypes,
  updatePlannedSession,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';

type Activity = { id: string; label: string };
type Reason = { id: number; label_fr: string };
type SessionRow = {
  id: string;
  updated_at: string;
  origin: 'planned' | 'spontaneous';
  result_status: string | null;
  activity_type_id: string;
  planning_precision: 'datetime' | 'date' | 'week' | null;
  planned_date: string | null;
  planned_time: string | null;
  planned_week_start: string | null;
  planned_duration_minutes: number | null;
  planned_distance_meters: number | null;
  intention_note: string | null;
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
  return toIsoDate(value);
}

export function SessionEditPage() {
  const { sessionId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [session, setSession] = useState<SessionRow | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [reasons, setReasons] = useState<Reason[]>([]);
  const [precision, setPrecision] = useState<'datetime' | 'date' | 'week'>('datetime');
  const [plannedDate, setPlannedDate] = useState('');
  const [plannedTime, setPlannedTime] = useState('');
  const [plannedWeekStart, setPlannedWeekStart] = useState(() => mondayOf(new Date()));
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) {
      setError('Identifiant de séance manquant.');
      return;
    }

    let active = true;
    setSession(null);
    setError(null);

    void Promise.all([
      getSession(supabase, sessionId),
      getSystemAndOwnActivityTypes(supabase),
      getReasonCatalog(supabase),
    ])
      .then(([sessionResult, activityResult, reasonResult]) => {
        if (!active) return;
        if (sessionResult.error) {
          setError(publicErrorMessage(sessionResult.error, 'session'));
          return;
        }

        const row = sessionResult.data as SessionRow | null;
        if (!row) {
          setError('Séance introuvable.');
          return;
        }

        if (row.planning_precision) setPrecision(row.planning_precision);
        setPlannedDate(row.planned_date ?? '');
        setPlannedTime(row.planned_time?.slice(0, 5) ?? '');
        setPlannedWeekStart(row.planned_week_start ?? mondayOf(new Date()));
        setSession(row);

        if (activityResult.error) setError(publicErrorMessage(activityResult.error, 'session'));
        else setActivities((activityResult.data ?? []) as Activity[]);

        if (reasonResult.error) setError(publicErrorMessage(reasonResult.error, 'session'));
        else setReasons((reasonResult.data ?? []) as Reason[]);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(publicErrorMessage(cause, 'session'));
      });

    return () => { active = false; };
  }, [sessionId]);

  const planningChanged = useMemo(() => {
    if (!session) return false;
    return session.planning_precision !== precision
      || session.planned_date !== (precision === 'week' ? null : plannedDate || null)
      || (session.planned_time?.slice(0, 5) ?? null) !== (precision === 'datetime' ? plannedTime || null : null)
      || session.planned_week_start !== (precision === 'week' ? plannedWeekStart || null : null);
  }, [session, precision, plannedDate, plannedTime, plannedWeekStart]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || submitting) return;

    const form = new FormData(event.currentTarget);
    const secondary = planningChanged ? form.getAll('secondaryReason').map(Number) : [];
    if (secondary.length > 2) {
      setError('Choisissez au maximum deux raisons secondaires.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const result = await updatePlannedSession(supabase, {
        sessionId: session.id,
        expectedUpdatedAt: session.updated_at,
        activityTypeId: String(form.get('activityTypeId')),
        planningPrecision: precision,
        plannedDate: precision === 'week' ? undefined : plannedDate,
        plannedTime: precision === 'datetime' ? plannedTime : undefined,
        plannedWeekStart: precision === 'week' ? plannedWeekStart : undefined,
        plannedDurationMinutes: form.get('duration') ? Number(form.get('duration')) : undefined,
        plannedDistanceMeters: form.get('distance') ? Number(form.get('distance')) : undefined,
        intentionNote: String(form.get('intentionNote') ?? '') || undefined,
        primaryReasonId: planningChanged && form.get('primaryReason') ? Number(form.get('primaryReason')) : undefined,
        secondaryReasonIds: secondary,
        reasonFreeText: planningChanged ? String(form.get('reasonFreeText') ?? '') || undefined : undefined,
      });

      if (result.error) {
        if (result.error.code === '40001') {
          setError('Cette séance a changé depuis son chargement. Rechargez-la avant de modifier ce que vous souhaitez conserver.');
        } else {
          setError(publicErrorMessage(result.error, 'session'));
        }
        return;
      }

      navigate(`/seances/${session.id}`, { replace: true });
    } catch (cause) {
      setError(publicErrorMessage(cause, 'session'));
    } finally {
      setSubmitting(false);
    }
  }

  async function onDelete() {
    if (!session || deleting) return;
    if (!window.confirm('Supprimer cette séance prévue ? Cette action ne peut pas être annulée.')) return;

    setDeleting(true);
    setError(null);

    try {
      const result = await deletePlannedSession(supabase, {
        sessionId: session.id,
        expectedUpdatedAt: session.updated_at,
      });

      if (result.error) {
        if (result.error.code === '40001') {
          setError('Cette séance a changé depuis son chargement. Rechargez-la avant de décider de la supprimer.');
        } else {
          setError(publicErrorMessage(result.error, 'session'));
        }
        return;
      }

      navigate('/semaine', { replace: true });
    } catch (cause) {
      setError(publicErrorMessage(cause, 'session'));
    } finally {
      setDeleting(false);
    }
  }

  if (error && !session) return <p role="alert">{error}</p>;
  if (!session) return <p role="status">Chargement…</p>;
  if (session.origin !== 'planned' || session.result_status) {
    return <section><h1>Séance non modifiable</h1><p>Cette séance n’est plus dans un état modifiable.</p><p><Link to={`/seances/${session.id}`}>Retour à la séance</Link></p></section>;
  }

  return (
    <section aria-labelledby="edit-session-title">
      <h1 id="edit-session-title">{searchParams.get('move') === '1' ? 'Déplacer / reporter la séance' : 'Modifier la séance'}</h1>
      <p><Link to={`/seances/${session.id}`}>Retour sans modifier</Link></p>
      <form key={session.updated_at} onSubmit={onSubmit} aria-busy={submitting}>
        <p><label>Activité <select name="activityTypeId" defaultValue={session.activity_type_id} required>{activities.map((activity) => <option key={activity.id} value={activity.id}>{activity.label}</option>)}</select></label></p>
        <p><label>Précision <select value={precision} onChange={(event) => setPrecision(event.target.value as typeof precision)}>
          <option value="datetime">Jour et heure</option>
          <option value="date">Jour</option>
          <option value="week">À placer dans la semaine</option>
        </select></label></p>
        {precision !== 'week' ? <p><label>Date <input type="date" value={plannedDate} onChange={(event) => setPlannedDate(event.target.value)} required /></label></p> : null}
        {precision === 'datetime' ? <p><label>Heure <input type="time" value={plannedTime} onChange={(event) => setPlannedTime(event.target.value)} required /></label></p> : null}
        {precision === 'week' ? <p><label>Lundi de la semaine <input type="date" value={plannedWeekStart} onChange={(event) => setPlannedWeekStart(event.target.value)} required /></label></p> : null}
        <p><label>Durée prévue (min) <input name="duration" type="number" min={1} max={10080} defaultValue={session.planned_duration_minutes ?? ''} /></label></p>
        <p><label>Distance prévue (m) <input name="distance" type="number" min={1} max={10000000} defaultValue={session.planned_distance_meters ?? ''} /></label></p>
        <p><label>Note d’intention <textarea name="intentionNote" rows={2} maxLength={500} defaultValue={session.intention_note ?? ''} /></label></p>

        {planningChanged ? <fieldset>
          <legend>Contexte du déplacement — facultatif</legend>
          <p><label>Raison principale <select name="primaryReason" defaultValue=""><option value="">Aucune</option>{reasons.map((reason) => <option key={reason.id} value={reason.id}>{reason.label_fr}</option>)}</select></label></p>
          <fieldset><legend>Raisons secondaires — maximum 2</legend>{reasons.map((reason) => <label key={reason.id} style={{ display: 'block' }}><input type="checkbox" name="secondaryReason" value={reason.id} /> {reason.label_fr}</label>)}</fieldset>
          <p><label>Précision facultative <textarea name="reasonFreeText" rows={2} maxLength={280} /></label></p>
          <p><small>Ne saisissez pas d’informations médicales détaillées dans ce champ.</small></p>
        </fieldset> : null}

        {error ? <p role="alert">{error}</p> : null}
        <button type="submit" disabled={submitting || deleting}>{submitting ? 'Enregistrement…' : 'Enregistrer'}</button>
      </form>
      <hr />
      <h2>Supprimer la séance</h2>
      <p>La suppression concerne uniquement cette séance prévue. Une séance déjà renseignée ne peut pas être supprimée ici.</p>
      <button type="button" onClick={() => void onDelete()} disabled={submitting || deleting}>{deleting ? 'Suppression…' : 'Supprimer cette séance'}</button>
    </section>
  );
}
