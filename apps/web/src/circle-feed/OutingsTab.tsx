import { useCallback, useEffect, useState } from 'react';
import { ActionButton, EmptyState, InlineNotice, LoadingState } from '@myrte/ui';
import {
  createOuting,
  getCommunes,
  joinOuting,
  leaveOuting,
  searchOutings,
  type OutingResult,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { socialErrorMessage } from '../lib/social-errors';
import { WEEKDAYS, weekdayLabel } from './helpers';

type Commune = { id: string; name: string; department: string };
type Activity = { id: string; label: string };
const RADII = [5, 10, 15, 25, 50, 100];

export function OutingsTab() {
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [commune, setCommune] = useState('nancy');
  const [radius, setRadius] = useState(15);
  const [results, setResults] = useState<OutingResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    commune: 'nancy',
    weekday: 3,
    time: '18:30',
    activity: '',
    minutes: 45,
    isPublic: false,
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void getCommunes(supabase).then(({ data }) => setCommunes((data ?? []) as Commune[]));
    void supabase
      .from('activity_types')
      .select('id,label')
      .is('hidden_at', null)
      .order('label')
      .then(({ data }) => {
        const list = (data ?? []) as Activity[];
        setActivities(list);
        setForm((f) => ({ ...f, activity: f.activity || list[0]?.id || '' }));
      });
  }, []);

  const search = useCallback(async () => {
    setResults(null);
    const { data, error: err } = await searchOutings(supabase, commune, radius);
    if (err) {
      setError(socialErrorMessage(err));
      setResults([]);
    } else {
      setError(null);
      setResults((data ?? []) as OutingResult[]);
    }
  }, [commune, radius]);

  useEffect(() => {
    void search();
  }, [search]);

  async function toggleJoin(o: OutingResult) {
    const { error: err } = o.joined
      ? await leaveOuting(supabase, o.id)
      : await joinOuting(supabase, o.id);
    if (err) setError(socialErrorMessage(err));
    else await search();
  }

  async function create() {
    if (busy || form.title.trim().length < 3 || !form.activity) return;
    setBusy(true);
    const { error: err } = await createOuting(supabase, {
      title: form.title,
      communeId: form.commune,
      weekday: form.weekday,
      startTime: form.time,
      activityTypeId: form.activity,
      durationMinutes: form.minutes,
      isPublic: form.isPublic,
    });
    setBusy(false);
    if (err) return setError(socialErrorMessage(err));
    setForm((f) => ({ ...f, title: '' }));
    await search();
  }

  return (
    <div className="cf-stack">
      <section className="cf-card" aria-label="Chercher une sortie">
        <div className="cf-row">
          <label className="cf-inline-field">
            <span>Ville</span>
            <select value={commune} onChange={(e) => setCommune(e.target.value)}>
              {communes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="cf-inline-field">
            <span>Rayon</span>
            <select value={radius} onChange={(e) => setRadius(Number(e.target.value))}>
              {RADII.map((r) => (
                <option key={r} value={r}>
                  {r} km autour
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="cf-muted">
          Aucune position n’est utilisée : vous choisissez la ville vous-même.
        </p>
      </section>

      {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
      {results === null ? <LoadingState label="Recherche des sorties" lines={2} /> : null}
      {results?.length === 0 ? (
        <EmptyState title="Aucune sortie dans ce rayon">
          Élargissez le rayon ou proposez la vôtre ci-dessous.
        </EmptyState>
      ) : null}
      {results?.map((o) => (
        <article key={o.id} className="cf-post">
          <header className="cf-post-head">
            <strong>{o.title}</strong>
            <span className="cf-muted">
              {o.commune_name}
              {o.distance_km > 0 ? ` · ${o.distance_km} km` : ''}
            </span>
          </header>
          <p>
            {weekdayLabel(o.weekday)} à {o.start_time} · {o.activity_label} · {o.duration_minutes}{' '}
            min
            {o.route_km ? ` · ${o.route_km} km` : ''}
          </p>
          <p className="cf-muted">
            Proposé par {o.is_mine ? 'vous' : o.organizer_display} · {o.participants_count}{' '}
            participant
            {o.participants_count > 1 ? 's' : ''}
            {o.is_public ? ' · ouverte à tous' : ''}
          </p>
          <ActionButton
            variant={o.joined ? 'secondary' : 'primary'}
            size="m"
            onClick={() => void toggleJoin(o)}
          >
            {o.joined ? 'Je ne participe plus' : 'Je participe'}
          </ActionButton>
        </article>
      ))}

      <details className="cf-card">
        <summary>Proposer une sortie</summary>
        <form
          className="cf-stack"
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
              placeholder="Blablarun, EF 45 min"
            />
          </label>
          <div className="cf-row">
            <label className="cf-inline-field">
              <span>Ville</span>
              <select
                value={form.commune}
                onChange={(e) => setForm({ ...form, commune: e.target.value })}
              >
                {communes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="cf-inline-field">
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
            <label className="cf-inline-field">
              <span>Heure</span>
              <input
                type="time"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
              />
            </label>
          </div>
          <div className="cf-row">
            <label className="cf-inline-field">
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
            <label className="cf-inline-field">
              <span>Durée (min)</span>
              <input
                type="number"
                min={5}
                max={600}
                value={form.minutes}
                onChange={(e) => setForm({ ...form, minutes: Number(e.target.value) })}
              />
            </label>
          </div>
          <label className="cf-check">
            <input
              type="checkbox"
              checked={form.isPublic}
              onChange={(e) => setForm({ ...form, isPublic: e.target.checked })}
            />
            <span>Ouverte à tous les membres (par défaut : mes amis seulement)</span>
          </label>
          <ActionButton type="submit" size="m" busy={busy} disabled={form.title.trim().length < 3}>
            Proposer la sortie
          </ActionButton>
        </form>
      </details>
    </div>
  );
}
