import { useCallback, useEffect, useRef, useState } from 'react';
import { EmptyState, InlineNotice, LoadingState, PlusIcon, useUndo } from '@myrte/ui';
import {
  cancelOuting,
  joinOuting,
  leaveOuting,
  searchOutings,
  type OutingResult,
} from '@myrte/database';
import { Link } from '../app/Link';
import { hourLabel } from '../lib/format-planned';
import { supabase } from '../lib/supabase';
import { socialErrorMessage } from '../lib/social-errors';
import { weekdayLabel } from './helpers';
import { CommunePicker, type PickedCommune } from './CommunePicker';
import { OutingForm } from './OutingForm';
import { SubView } from './SubView';

const NANCY: PickedCommune = { id: '54395', name: 'Nancy', department: '54' };
const RADII = [5, 10, 15, 25, 50, 100];
const FIRST = 5;

export function OutingsTab() {
  const [commune, setCommune] = useState<PickedCommune>(NANCY);
  const [radius, setRadius] = useState(15);
  const [results, setResults] = useState<OutingResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<{ text: string; planned: boolean } | null>(null);
  const [adding, setAdding] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [removedId, setRemovedId] = useState<string | null>(null);
  const undo = useUndo();
  const latest = useRef(0);

  const search = useCallback(async () => {
    // Une réponse lente d'une ancienne recherche ne remplace pas la plus récente.
    const version = ++latest.current;
    const { data, error: err } = await searchOutings(supabase, commune.id, radius);
    if (version !== latest.current) return;
    if (err) {
      setError(socialErrorMessage(err));
      setResults((current) => current ?? []);
    } else {
      setError(null);
      setResults((data ?? []) as OutingResult[]);
    }
  }, [commune, radius]);

  useEffect(() => {
    setResults(null);
    setShowAll(false);
    void search();
  }, [search]);

  async function toggleJoin(o: OutingResult) {
    if (busyId) return;
    setBusyId(o.id);
    setStatus(null);
    const { data, error: err } = o.joined
      ? await leaveOuting(supabase, o.id)
      : await joinOuting(supabase, o.id);
    // La liste reste en place pendant la relecture : rien ne saute sous le doigt.
    if (err) setError(socialErrorMessage(err));
    else {
      await search();
      setStatus({
        planned: !o.joined && data === true,
        text: o.joined
          ? `Vous ne participez plus à « ${o.title} ».`
          : data === true
            ? `« ${o.title} » est dans votre semaine-type, chaque ${weekdayLabel(o.weekday).toLowerCase()} à ${hourLabel(o.start_time)}.`
            : 'Vous participez, mais la sortie n’a pas pu entrer dans votre semaine-type : elle est complète, ou cette activité n’y existe pas.',
      });
    }
    setBusyId(null);
  }

  /** Droit à l'erreur : la sortie disparaît tout de suite, l'annulation part après 5 s. */
  function cancel(o: OutingResult) {
    setRemovedId(o.id);
    undo({
      message: 'Sortie annulée',
      onUndo: () => setRemovedId(null),
      commit: async () => {
        const { error: err } = await cancelOuting(supabase, o.id);
        if (err) setError(socialErrorMessage(err));
        else await search();
        setRemovedId(null);
      },
    });
  }

  if (adding)
    return (
      <SubView back="Sorties" onBack={() => setAdding(false)} title="Proposer une sortie">
        <OutingForm
          commune={commune}
          onCreated={() => {
            setAdding(false);
            void search();
          }}
        />
      </SubView>
    );

  const visible = results?.filter((o) => o.id !== removedId) ?? null;
  const shown = showAll ? visible : visible?.slice(0, FIRST);
  return (
    <div className="ak-stack">
      <section className="ak-search" aria-label="Chercher une sortie">
        <CommunePicker label="Ville" value={commune} onChange={setCommune} />
        <label className="cf-field">
          <span>Rayon</span>
          <select value={radius} onChange={(e) => setRadius(Number(e.target.value))}>
            {RADII.map((r) => (
              <option key={r} value={r}>
                {r} km
              </option>
            ))}
          </select>
        </label>
        <p className="ak-fine">Vous choisissez la ville : aucune position n’est utilisée.</p>
      </section>
      <button type="button" className="btn soft" onClick={() => setAdding(true)}>
        <PlusIcon />
        Proposer une sortie
      </button>

      {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
      {status ? (
        <p role="status" className="ak-saved" key={status.text}>
          {status.text}{' '}
          {status.planned ? <Link to="/objectifs?volet=semaine">Voir ma semaine-type</Link> : null}
        </p>
      ) : null}
      {results === null ? <LoadingState label="Recherche des sorties" lines={2} /> : null}
      {visible?.length === 0 && !error ? (
        <EmptyState title="Aucune sortie dans ce rayon">
          Élargissez le rayon ou proposez la vôtre.
        </EmptyState>
      ) : null}
      {shown && shown.length > 0 ? (
        <ul className="ak-list">
          {shown.map((o) => (
            <li key={o.id} className="cf-outing">
              <div>
                <strong>{o.title}</strong>
                <small>
                  {weekdayLabel(o.weekday)}, {hourLabel(o.start_time)} · {o.duration_minutes} min
                  {o.route_km ? ` · ${o.route_km} km` : ''}
                </small>
                <small>
                  {o.activity_label} · {o.commune_name}
                  {o.distance_km > 0 ? ` à ${o.distance_km} km` : ''} ·{' '}
                  {o.is_mine ? 'proposée par vous' : `par ${o.organizer_display}`} ·{' '}
                  {o.participants_count} personne{o.participants_count > 1 ? 's' : ''}
                </small>
              </div>
              <button
                type="button"
                className="ak-pill"
                aria-pressed={o.joined}
                aria-label={`Je participe : ${o.title}`}
                disabled={busyId !== null}
                onClick={() => void toggleJoin(o)}
              >
                Je participe
              </button>
              {o.is_mine ? (
                <button
                  type="button"
                  className="link ak-danger"
                  aria-label={`Annuler la sortie : ${o.title}`}
                  onClick={() => cancel(o)}
                >
                  Annuler la sortie
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {!showAll && visible && visible.length > FIRST ? (
        <button type="button" className="link ak-aside" onClick={() => setShowAll(true)}>
          {visible.length - FIRST === 1
            ? 'Voir l’autre sortie'
            : `Voir les ${visible.length - FIRST} autres sorties`}
        </button>
      ) : null}
    </div>
  );
}
