import { InlineNotice } from '@myrte/ui';
import { createChallenge } from '@myrte/database';
import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { socialErrorMessage } from '../lib/social-errors';
import {
  CREATABLE,
  FORMAT_HINTS,
  FORMAT_LABELS,
  challengePeriod,
  rangeLabel,
  type CreatableFormat,
} from './challenge-labels';

export function ChallengeForm({ onCreated }: { onCreated: (id: string | null) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(() => ({
    format: 'relative_effort' as CreatableFormat,
    title: '',
    start: 'now' as 'now' | 'monday',
    weeks: '1' as '1' | '4',
    metric: 'km' as 'km' | 'minutes',
    target: '',
    goal: '',
  }));
  const period = challengePeriod(form.start, Number(form.weeks) as 1 | 4);
  const measured = form.format === 'relative_effort' || form.format === 'team_vs_team';
  const counted = measured || form.format === 'week_contract';

  async function create() {
    if (busy || form.title.trim().length < 3) return;
    setBusy(true);
    setError(null);
    const { data, error: err } = await createChallenge(supabase, {
      format: form.format,
      title: form.title,
      startsOn: period.startsOn,
      endsOn: period.endsOn,
      metric: measured ? form.metric : 'sessions',
      targetValue: counted && form.target ? Number(form.target) : null,
      goalLabel: form.format === 'crossed_caps' && form.goal.trim() ? form.goal.trim() : null,
    });
    setBusy(false);
    if (err) return setError(socialErrorMessage(err));
    onCreated(typeof data === 'string' ? data : null);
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
        <span>Format</span>
        <select
          value={form.format}
          aria-describedby="defi-format-aide"
          onChange={(e) => setForm({ ...form, format: e.target.value as CreatableFormat })}
        >
          {CREATABLE.map((f) => (
            <option key={f} value={f}>
              {FORMAT_LABELS[f]}
            </option>
          ))}
        </select>
        <small id="defi-format-aide">{FORMAT_HINTS[form.format]}</small>
      </label>
      <label className="cf-field">
        <span>Titre</span>
        <input
          value={form.title}
          maxLength={80}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
      </label>
      <div className="ak-pair">
        <label className="cf-field">
          <span>Début</span>
          <select
            value={form.start}
            aria-describedby="defi-periode"
            onChange={(e) => setForm({ ...form, start: e.target.value as typeof form.start })}
          >
            <option value="now">Aujourd’hui</option>
            <option value="monday">Lundi prochain</option>
          </select>
        </label>
        <label className="cf-field">
          <span>Durée</span>
          <select
            value={form.weeks}
            aria-describedby="defi-periode"
            onChange={(e) => setForm({ ...form, weeks: e.target.value as typeof form.weeks })}
          >
            <option value="1">1 semaine</option>
            <option value="4">4 semaines</option>
          </select>
        </label>
        <p className="ak-fine ak-wide" id="defi-periode">
          {rangeLabel(period.startsOn, period.endsOn)}.
          {form.start === 'now' ? ' Les séances faites depuis lundi comptent.' : ''}
        </p>
      </div>
      {measured ? (
        <div className="ak-pair">
          <label className="cf-field">
            <span>Mesure</span>
            <select
              value={form.metric}
              onChange={(e) => setForm({ ...form, metric: e.target.value as typeof form.metric })}
            >
              <option value="km">Kilomètres</option>
              <option value="minutes">Minutes</option>
            </select>
          </label>
          <label className="cf-field">
            <span>Mon contrat ({form.metric === 'km' ? 'km' : 'min'})</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={form.target}
              onChange={(e) => setForm({ ...form, target: e.target.value })}
            />
          </label>
        </div>
      ) : null}
      {form.format === 'week_contract' ? (
        <label className="cf-field">
          <span>Mes séances prévues</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={form.target}
            onChange={(e) => setForm({ ...form, target: e.target.value })}
          />
        </label>
      ) : null}
      {form.format === 'crossed_caps' ? (
        <label className="cf-field">
          <span>Mon cap (facultatif)</span>
          <input
            value={form.goal}
            maxLength={120}
            onChange={(e) => setForm({ ...form, goal: e.target.value })}
          />
        </label>
      ) : null}
      {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
      <div className="ak-save">
        <button
          type="submit"
          className="btn now big"
          disabled={busy || form.title.trim().length < 3}
        >
          {busy ? 'Enregistrement…' : 'Lancer le défi'}
        </button>
      </div>
    </form>
  );
}
