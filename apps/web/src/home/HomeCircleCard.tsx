import {
  getHomeCircle,
  leaveOuting,
  respondSupportRequest,
  type HomeCircle,
} from '@myrte/database';
import { ChevronRightIcon, ZapIcon } from '@myrte/ui';
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { Link } from '../app/Link';
import { weekdayLabel } from '../circle-feed/helpers';
import { hourLabel } from '../lib/format-planned';
import { socialErrorMessage } from '../lib/social-errors';
import { supabase } from '../lib/supabase';
import { lastCircleVisit } from './circle-visit';
import { activeSentence, newsSentence } from './circle-sentences';

const BOOSTS = [
  { key: 'boost_short', label: 'Même 20 min en EF, ça compte !' },
  { key: 'boost_first_minutes', label: 'Lance juste les 5 premières minutes !' },
  {
    key: 'boost_with_you',
    label: 'Je suis avec toi. Tu peux aussi adapter la séance si tu en as besoin.',
  },
  { key: 'boost_walk', label: 'Une marche tranquille, ça compte aussi.' },
  { key: 'boost_together', label: 'On la fait ensemble cette semaine ?' },
  { key: 'boost_other_day', label: 'Et si tu la décalais à un jour plus calme ?' },
  {
    key: 'boost_rest',
    label: 'Si tu as besoin de souffler, repose-toi. Ça fait partie du rythme.',
  },
  { key: 'boost_listen', label: 'Prends ton temps. Je suis là si tu veux en parler.' },
] as const;

/** Un complément de l'accueil : si sa lecture échoue, il ne s'affiche pas. */
export async function loadHomeCircle(userId: string | null): Promise<HomeCircle | null> {
  try {
    const { data, error } = await getHomeCircle(supabase, userId ? lastCircleVisit(userId) : null);
    return error ? null : (data as HomeCircle | null);
  } catch {
    return null;
  }
}

/** Un proche a un coup de mou : une ligne, les réponses toutes prêtes se déplient. */
export function HomeSos({ support }: { support: HomeCircle['support'] }) {
  const [answered, setAnswered] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [allWords, setAllWords] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const call = support.find((request) => !answered.includes(request.id));

  async function boost(id: string, name: string, key: (typeof BOOSTS)[number]['key']) {
    if (busy) return;
    setBusy(true);
    setError(null);
    const { error: err } = await respondSupportRequest(supabase, id, key);
    setBusy(false);
    if (err) return setError(socialErrorMessage(err));
    setAnswered((ids) => [...ids, id]);
    setOpen(false);
    setStatus(`Message envoyé à ${name}`);
  }

  return (
    <>
      {call ? (
        <section className="ak-card ak-sos" aria-labelledby="sos-title">
          <div className="ak-friend">
            <h2 id="sos-title" className="h3">
              <ZapIcon size={20} />
              <span>{call.name} a un coup de mou</span>
            </h2>
            <button
              type="button"
              className="ak-pill"
              aria-expanded={open}
              aria-label={`Répondre à ${call.name}`}
              onClick={() => setOpen((shown) => !shown)}
            >
              Répondre
            </button>
          </div>
          {open ? (
            <div
              className="ak-sos-answers ak-unfold"
              role="group"
              aria-label={`Un mot pour ${call.name}`}
            >
              {BOOSTS.slice(0, allWords ? undefined : 3).map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  className="btn soft"
                  disabled={busy}
                  onClick={() => void boost(call.id, call.name, key)}
                >
                  {label}
                </button>
              ))}
              {allWords ? null : (
                <button
                  type="button"
                  className="link ak-aside"
                  onClick={(event) => {
                    // Le bouton disparaît : le focus passe au premier mot qui arrive à sa place.
                    const list = event.currentTarget.parentElement;
                    flushSync(() => setAllWords(true));
                    list?.querySelectorAll('button')[3]?.focus();
                  }}
                >
                  D’autres mots
                </button>
              )}
            </div>
          ) : null}
          {error ? <p role="alert">{error}</p> : null}
        </section>
      ) : null}
      {status ? (
        <p role="status" className="ak-saved" key={answered.length}>
          {status}
        </p>
      ) : null}
    </>
  );
}

/** Le Cercle sur l'accueil : sous la séance du jour, jamais avant elle. */
export function HomeCircleCard({ circle: data }: { circle: HomeCircle }) {
  const [settled, setSettled] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const cancelled = data.cancelled_outings.find((outing) => !settled.includes(outing.id));
  const active = activeSentence(data.active);
  const news = newsSentence(data);
  const word = data.words[0];

  async function settle(id: string, keepSlot: boolean) {
    if (busy) return;
    setBusy(true);
    setError(null);
    const { error: err } = await leaveOuting(supabase, id, keepSlot);
    setBusy(false);
    if (err) return setError(socialErrorMessage(err));
    setSettled((ids) => [...ids, id]);
    setStatus(keepSlot ? 'Le créneau reste dans votre semaine.' : 'Créneau retiré.');
  }

  return (
    <>
      {cancelled ? (
        <section className="ak-card" aria-labelledby="cancelled-outing-title">
          <h2 id="cancelled-outing-title" className="h3">
            « {cancelled.title} » est annulée
          </h2>
          <p>
            Votre semaine-type garde le créneau du {weekdayLabel(cancelled.weekday).toLowerCase()} à{' '}
            {hourLabel(cancelled.start_time)}.
          </p>
          <div className="ak-after-actions">
            <button
              type="button"
              className="btn soft"
              disabled={busy}
              onClick={() => void settle(cancelled.id, false)}
            >
              Retirer
            </button>
            <button
              type="button"
              className="btn soft"
              disabled={busy}
              onClick={() => void settle(cancelled.id, true)}
            >
              Garder
            </button>
          </div>
          {error ? <p role="alert">{error}</p> : null}
        </section>
      ) : null}
      {status ? (
        <p role="status" className="ak-saved" key={settled.length}>
          {status}
        </p>
      ) : null}
      {word || active || news ? (
        <section className="ak-block" aria-labelledby="home-circle-title">
          <h2 id="home-circle-title" className="h3">
            Mon Cercle
          </h2>
          <ul className="ak-list">
            {word ? (
              <li>
                <p className="ak-row">
                  <span>
                    {word.name} : « {word.label} »
                  </span>
                </p>
              </li>
            ) : null}
            {active ? (
              <li>
                <Link className="ak-row" to="/cercle">
                  <span>{active}</span>
                  <ChevronRightIcon size={18} />
                </Link>
              </li>
            ) : null}
            {news ? (
              <li>
                <Link className="ak-row" to={data.requests > 0 ? '/cercle' : '/cercle/fil'}>
                  <span>{news}</span>
                  <ChevronRightIcon size={18} />
                </Link>
              </li>
            ) : null}
          </ul>
        </section>
      ) : null}
    </>
  );
}
