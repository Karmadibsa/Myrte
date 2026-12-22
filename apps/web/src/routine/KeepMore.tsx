import { getMyRoutine, saveMyRoutineSlot } from '@myrte/database';
import { useEffect, useState } from 'react';
import { Link } from '../app/Link';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { keepMoreOf, type DoneSession, type KeepMore as Offer } from './keep-more';
import { requireRoutine } from './routine';

/** Une proposition facultative, juste après « J'ai fait plus ». Rien ne change sans un geste. */
export function KeepMore({ done }: { done: DoneSession }) {
  const [offer, setOffer] = useState<Offer | null>(null);
  const [state, setState] = useState<'ask' | 'busy' | 'kept' | 'declined'>('ask');
  const [error, setError] = useState<string | null>(null);
  const key = JSON.stringify(done);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const { data, error: failure } = await getMyRoutine(supabase);
        if (active && !failure)
          setOffer(keepMoreOf(requireRoutine(data), JSON.parse(key) as DoneSession));
      } catch {
        // Une proposition de confort : la séance, elle, est déjà enregistrée.
      }
    })();
    return () => {
      active = false;
    };
  }, [key]);

  if (!offer || state === 'declined') return null;
  if (state === 'kept')
    return (
      <p role="status">
        Semaine-type mise à jour : {offer.label}.{' '}
        <Link className="link" to="/semaine">
          Voir ma semaine
        </Link>
      </p>
    );

  async function keep(next: Offer['next']) {
    setState('busy');
    setError(null);
    try {
      const { error: failure } = await saveMyRoutineSlot(supabase, next);
      if (failure) throw failure;
      setState('kept');
    } catch (cause) {
      setError(publicErrorMessage(cause, 'session'));
      setState('ask');
    }
  }

  return (
    <section className="ak-card ak-nudge" aria-labelledby="keep-more-title">
      <h2 id="keep-more-title" className="h3">
        Passer à {offer.label} les prochaines semaines ?
      </h2>
      <p className="ak-fine">
        {offer.habit}, dans votre semaine-type. Rester comme avant va aussi.
      </p>
      {error ? <p role="alert">{error}</p> : null}
      <p className="ak-inline">
        <button
          type="button"
          className="btn soft"
          disabled={state === 'busy'}
          onClick={() => void keep(offer.next)}
        >
          {state === 'busy' ? 'Mise à jour…' : 'Mettre à jour'}
        </button>{' '}
        <button
          type="button"
          className="link"
          disabled={state === 'busy'}
          onClick={() => setState('declined')}
        >
          Garder comme avant
        </button>
      </p>
    </section>
  );
}
