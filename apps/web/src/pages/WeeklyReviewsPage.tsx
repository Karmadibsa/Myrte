import { useEffect, useState } from 'react';
import { getWeeklyReviews, submitWeeklyReview } from '@myrte/database';
import type { SubmitWeeklyReviewInput } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import { queueOfflineMutation } from '../offline/mutations';

function currentMonday() {
  const now = new Date();
  const day = now.getDay() || 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - day + 1);
  return monday.toISOString().slice(0, 10);
}

export function WeeklyReviewsPage() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [queuedMessage, setQueuedMessage] = useState<string | null>(null);
  async function refresh() {
    const result = await getWeeklyReviews(supabase);
    if (result.error) setError(result.error.message); else setReviews(result.data ?? []);
  }
  useEffect(() => { void refresh(); }, []);
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input: SubmitWeeklyReviewInput = {
      weekStart: String(form.get('weekStart')),
      helpedOrComplicatedText: String(form.get('reflection') ?? ''),
      wantsChange: String(form.get('wantsChange')) as 'yes' | 'no' | 'unsure',
    };
    if (!navigator.onLine) {
      if (!user) { setError('Connexion requise pour conserver ce bilan hors ligne.'); return; }
      await queueOfflineMutation(user.id, { kind: 'submit_weekly_review', payload: input });
      setQueuedMessage('Bilan conservé sur cet appareil. Il sera envoyé au retour de la connexion.');
      setError(null);
      return;
    }
    const result = await submitWeeklyReview(supabase, input);
    if (result.error) setError(result.error.message); else { setQueuedMessage(null); await refresh(); }
  }
  return <section><h1>Bilans</h1><form onSubmit={onSubmit}>
    <p><label>Semaine du <input type="date" name="weekStart" defaultValue={currentMonday()} required /></label></p>
    <p><label>Qu’est-ce qui vous a aidé ou compliqué la semaine ? <textarea name="reflection" rows={4} maxLength={2000} /></label></p>
    <fieldset><legend>Souhaitez-vous essayer de changer quelque chose ?</legend>
      <label><input type="radio" name="wantsChange" value="yes" /> Oui</label>{' '}
      <label><input type="radio" name="wantsChange" value="no" /> Non</label>{' '}
      <label><input type="radio" name="wantsChange" value="unsure" defaultChecked /> Je ne sais pas encore</label>
    </fieldset>
    {queuedMessage ? <p role="status">{queuedMessage}</p> : null}
    {error ? <p role="alert">{error}</p> : null}<button type="submit">Enregistrer le bilan</button>
  </form><h2>Bilans enregistrés</h2><ul>{reviews.map((r) => <li key={r.id}>{r.week_start} — {r.wants_change}</li>)}</ul></section>;
}
