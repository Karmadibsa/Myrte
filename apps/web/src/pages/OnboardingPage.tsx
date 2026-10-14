import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { completeOnboarding, getSystemAndOwnActivityTypes } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { toPublicActionError, type PublicActionError } from '../lib/user-errors';

type Activity = { id: string; label: string };

export function OnboardingPage() {
  const navigate = useNavigate();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<PublicActionError | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void getSystemAndOwnActivityTypes(supabase)
      .then(({ data, error }) => {
        if (error) setError(toPublicActionError(error, 'activity_catalog'));
        else setActivities((data ?? []) as Activity[]);
      })
      .catch((cause) => {
        setError(toPublicActionError(cause, 'activity_catalog'));
      });
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const realisticMin=Number(form.get('realisticMin') ?? 0);
    const normalRhythm=Number(form.get('normalRhythm') ?? 0);

    if (realisticMin>normalRhythm) {
      setError({ code: 'validation', message: 'Le minimum réaliste ne peut pas dépasser le rythme normal.' });
      setSaving(false);
      return;
    }

    try {
      const result = await completeOnboarding(supabase, {
        displayName: String(form.get('displayName') ?? ''),
        socialHandle: String(form.get('socialHandle') ?? '') || undefined,
        currentSituation: String(form.get('currentSituation') ?? 'restarting') as 'starting' | 'restarting' | 'irregular' | 'stable' | 'other',
        whyText: String(form.get('whyText') ?? '') || undefined,
        goalText: String(form.get('goalText') ?? '') || undefined,
        realisticMinSessionsPerWeek: realisticMin,
        normalSessionsPerWeek: normalRhythm,
        activityTypeIds: selected,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris',
      });
      if (result.error) {
        setError(toPublicActionError(result.error, 'onboarding'));
        return;
      }
      navigate('/accueil', { replace: true });
    } catch (cause) {
      setError(toPublicActionError(cause, 'onboarding'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="onboarding-title">
      <h1 id="onboarding-title">Configurer Myrte</h1>
      <p>Écran fonctionnel provisoire. La présentation finale sera définie après l’audit Figma.</p>
      <form onSubmit={onSubmit}>
        <p><label>Nom ou pseudo <input name="displayName" required maxLength={80} /></label></p>
        <p><label>Identifiant social <input name="socialHandle" minLength={3} maxLength={30} pattern="[A-Za-z0-9_-]+" /></label></p>
        <p><label>Situation actuelle <select name="currentSituation" defaultValue="restarting">
          <option value="starting">Je commence</option>
          <option value="restarting">Je reprends</option>
          <option value="irregular">Ma pratique est irrégulière</option>
          <option value="stable">Ma pratique est plutôt stable</option>
          <option value="other">Autre</option>
        </select></label></p>
        <p><label>Pourquoi souhaitez-vous bouger davantage ? <textarea name="whyText" rows={3} maxLength={2000} /></label></p>
        <p><label>Votre objectif personnel <textarea name="goalText" rows={3} maxLength={2000} /></label></p>
        <p><label>Minimum réaliste de séances/semaine <input name="realisticMin" type="number" min={0} max={21} defaultValue={1} /></label></p>
        <p><label>Rythme normal souhaité <input name="normalRhythm" type="number" min={0} max={21} defaultValue={2} /></label></p>
        <fieldset>
          <legend>Activités pratiquées ou envisagées</legend>
          {activities.map((activity) => (
            <label key={activity.id} style={{ display: 'block' }}>
              <input
                type="checkbox"
                checked={selected.includes(activity.id)}
                onChange={(e) => setSelected((current) => e.target.checked ? [...current, activity.id] : current.filter((id) => id !== activity.id))}
              /> {activity.label}
            </label>
          ))}
        </fieldset>
        {error ? <p role="alert">{error.message} (Code : {error.code})</p> : null}
        <button type="submit" disabled={saving}>{saving ? 'Enregistrement…' : 'Continuer'}</button>
      </form>
    </section>
  );
}
