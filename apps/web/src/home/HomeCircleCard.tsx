import { getHomeCircle, respondSupportRequest, type HomeCircle } from '@myrte/database';
import { ChevronRightIcon, StarIcon, ZapIcon } from '@myrte/ui';
import { useState } from 'react';
import { Link } from '../app/Link';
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

/** Le Cercle en haut de l'accueil. */
export function HomeCircleCard({ circle: data }: { circle: HomeCircle }) {
  const [answered, setAnswered] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const call = data.support.find((request) => !answered.includes(request.id));
  const active = activeSentence(data.active);
  const news = newsSentence(data);

  async function boost(id: string, name: string, key: (typeof BOOSTS)[number]['key']) {
    if (busy) return;
    setBusy(true);
    setError(null);
    const { error: err } = await respondSupportRequest(supabase, id, key);
    setBusy(false);
    if (err) return setError(socialErrorMessage(err));
    setAnswered((ids) => [...ids, id]);
    setStatus(`Message envoyé à ${name}`);
  }

  return (
    <>
      {call ? (
        <section className="ak-card ak-sos" aria-labelledby="sos-title">
          <h2 id="sos-title" className="h3">
            <ZapIcon size={20} />
            <span>{call.name} a un coup de mou</span>
          </h2>
          <div className="ak-sos-answers" role="group" aria-label={`Répondre à ${call.name}`}>
            {BOOSTS.map(({ key, label }) => (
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
          </div>
          {error ? <p role="alert">{error}</p> : null}
        </section>
      ) : null}
      {status ? (
        <p role="status" className="ak-saved" key={answered.length}>
          {status}
        </p>
      ) : null}
      {data.answers[0] ? (
        <p className="ak-circle-line">
          <ZapIcon size={18} />
          <span>
            {data.answers[0].name} vous répond : « {data.answers[0].label} »
          </span>
        </p>
      ) : null}
      {active ? (
        <Link className="ak-circle-line" to="/cercle">
          <StarIcon size={18} />
          <span>{active}</span>
          <ChevronRightIcon size={18} />
        </Link>
      ) : null}
      {news ? (
        <Link className="ak-circle-line" to={data.requests > 0 ? '/cercle' : '/cercle/fil'}>
          <span>{news}</span>
          <ChevronRightIcon size={18} />
        </Link>
      ) : null}
    </>
  );
}
