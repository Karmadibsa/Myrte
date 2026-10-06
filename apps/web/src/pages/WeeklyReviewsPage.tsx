import { useEffect, useState } from 'react';
import { getWeeklyReviews, submitWeeklyReview } from '@myrte/database';
import type { SubmitWeeklyReviewInput } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import { queueOfflineMutation } from '../offline/mutations';

type WeeklyReviewRow = {
  id: string;
  week_start: string;
  updated_at: string;
  wants_change: 'yes' | 'no' | 'unsure';
};

function localIsoDate(date: Date) {
  const year=date.getFullYear();
  const month=String(date.getMonth()+1).padStart(2,'0');
  const day=String(date.getDate()).padStart(2,'0');
  return `${year}-${month}-${day}`;
}

function currentMonday() {
  const now = new Date();
  const day = now.getDay() || 7;
  const monday = new Date(now);
  monday.setHours(12,0,0,0);
  monday.setDate(now.getDate() - day + 1);
  return localIsoDate(monday);
}

export function WeeklyReviewsPage() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<WeeklyReviewRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [queuedMessage, setQueuedMessage] = useState<string | null>(null);
  const [saving,setSaving]=useState(false);

  async function refresh() {
    const result = await getWeeklyReviews(supabase);
    if (result.error) setError(result.error.message);
    else setReviews((result.data ?? []) as WeeklyReviewRow[]);
  }

  useEffect(() => { void refresh(); }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(saving)return;

    const form = new FormData(event.currentTarget);
    const weekStart = String(form.get('weekStart'));

    if(weekStart>currentMonday()){
      setError('Le bilan ne peut pas être enregistré pour une semaine future.');
      return;
    }

    const existing = reviews.find((review) => review.week_start === weekStart);
    const input: SubmitWeeklyReviewInput = {
      weekStart,
      helpedOrComplicatedText: String(form.get('reflection') ?? ''),
      wantsChange: String(form.get('wantsChange')) as 'yes' | 'no' | 'unsure',
      expectedUpdatedAt: existing?.updated_at ?? null,
      clientRequestId: crypto.randomUUID(),
    };

    setSaving(true);
    setError(null);

    try{
      if (!navigator.onLine) {
        if (!user) {
          setError('Connexion requise pour conserver ce bilan hors ligne.');
          return;
        }
        await queueOfflineMutation(user.id, { kind: 'submit_weekly_review', payload: input });
        setQueuedMessage('Bilan conservé sur cet appareil. Il sera envoyé au retour de la connexion.');
        return;
      }

      const result = await submitWeeklyReview(supabase, input);
      if (result.error) {
        if (result.error.code === '40001') {
          setError('Ce bilan a été modifié depuis son chargement. Rechargez les bilans avant de choisir quoi conserver.');
        } else {
          setError(result.error.message);
        }
        return;
      }

      setQueuedMessage(null);
      await refresh();
    }catch(cause){
      setError(cause instanceof Error?cause.message:'weekly_review_submit_failed');
    }finally{
      setSaving(false);
    }
  }

  const maxWeek=currentMonday();

  return <section>
    <h1>Bilans</h1>
    <form onSubmit={onSubmit} aria-busy={saving}>
      <p><label>Semaine du <input type="date" name="weekStart" defaultValue={maxWeek} max={maxWeek} required /></label></p>
      <p><label>Qu’est-ce qui vous a aidé ou compliqué la semaine ? <textarea name="reflection" rows={4} maxLength={2000} /></label></p>
      <fieldset><legend>Souhaitez-vous essayer de changer quelque chose ?</legend>
        <label><input type="radio" name="wantsChange" value="yes" /> Oui</label>{' '}
        <label><input type="radio" name="wantsChange" value="no" /> Non</label>{' '}
        <label><input type="radio" name="wantsChange" value="unsure" defaultChecked /> Je ne sais pas encore</label>
      </fieldset>
      {queuedMessage ? <p role="status">{queuedMessage}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      <button type="submit" disabled={saving}>{saving?'Enregistrement…':'Enregistrer le bilan'}</button>
    </form>
    <h2>Bilans enregistrés</h2>
    <ul>{reviews.map((review) => <li key={review.id}>{review.week_start} — {review.wants_change}</li>)}</ul>
  </section>;
}
