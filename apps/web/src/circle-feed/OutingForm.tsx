import { InlineNotice } from '@myrte/ui';
import { createOuting } from '@myrte/database';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { socialErrorMessage } from '../lib/social-errors';
import { CommunePicker, type PickedCommune } from './CommunePicker';
import { WEEKDAYS } from './helpers';

type Activity = { id: string; label: string };

export function OutingForm({
  commune,
  onCreated,
}: {
  /** La ville de la recherche en cours, que la personne peut changer. */
  commune: PickedCommune;
  onCreated: () => void;
}) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    title: '',
    commune,
    weekday: 3,
    time: '18:30',
    activity: '',
    minutes: 45,
    isPublic: false,
  });

  useEffect(() => {
    void supabase
      .from('activity_types')
      .select('id,label')
      .is('hidden_at', null)
      .order('label')
      .then(({ data, error: err }) => {
        if (err) return setError(socialErrorMessage(err));
        const list = (data ?? []) as Activity[];
        setActivities(list);
        setForm((f) => ({ ...f, activity: f.activity || list[0]?.id || '' }));
      });
  }, []);

  async function create() {
    if (busy || form.title.trim().length < 3 || !form.activity) return;
    setBusy(true);
    setError(null);
    const { error: err } = await createOuting(supabase, {
      title: form.title,
      communeId: form.commune.id,
      weekday: form.weekday,
      startTime: form.time,
      activityTypeId: form.activity,
      durationMinutes: form.minutes,
      isPublic: form.isPublic,
    });
    setBusy(false);
    if (err) return setError(socialErrorMessage(err));
    onCreated();
  }

  return (
    <form
      className="ak-form"
      aria-busy={busy}
      onSubmit={(e) => {
        e.preventDefault();
        void create();
      }}
    >
      <label className="cf-field">
        <span>Titre</span>
        <input
          value={form.title}
          maxLength={80}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="Footing tranquille, 45 min"
        />
      </label>
      <div className="ak-pair">
        <label className="cf-field">
          <span>Activité</span>
          <select
            value={form.activity}
            onChange={(e) => setForm({ ...form, activity: e.target.value })}
          >
            {activities.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
        <label className="cf-field">
          <span>Durée (min)</span>
          <input
            type="number"
            inputMode="numeric"
            min={5}
            max={600}
            value={form.minutes}
            onChange={(e) => setForm({ ...form, minutes: Number(e.target.value) })}
          />
        </label>
        <label className="cf-field">
          <span>Jour</span>
          <select
            value={form.weekday}
            onChange={(e) => setForm({ ...form, weekday: Number(e.target.value) })}
          >
            {WEEKDAYS.map((d, i) => (
              <option key={d} value={i + 1}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label className="cf-field">
          <span>Heure</span>
          <input
            type="time"
            value={form.time}
            onChange={(e) => setForm({ ...form, time: e.target.value })}
          />
        </label>
      </div>
      <CommunePicker
        label="Ville"
        value={form.commune}
        onChange={(c) => setForm({ ...form, commune: c })}
      />
      <label className="cf-check">
        <input
          type="checkbox"
          checked={form.isPublic}
          onChange={(e) => setForm({ ...form, isPublic: e.target.checked })}
        />
        <span>Ouverte à tous les membres (sinon, seulement mes amis)</span>
      </label>
      {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
      <div className="ak-save">
        <button
          type="submit"
          className="btn now big"
          disabled={busy || form.title.trim().length < 3 || !form.activity}
        >
          {busy ? 'Enregistrement…' : 'Proposer la sortie'}
        </button>
      </div>
    </form>
  );
}
