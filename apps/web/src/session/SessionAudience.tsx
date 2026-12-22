import {
  getMySessionVisibility,
  setMySessionVisibility,
  type SessionVisibility,
  type SessionVisibilityLevel,
} from '@myrte/database';
import { useCallback, useId, useState } from 'react';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { usePrivateRead } from '../lib/usePrivateRead';
import { AUDIENCES, audienceNote, requireSessionVisibility } from './session-audience';

const audienceError = (cause: unknown) => publicErrorMessage(cause, 'session');

/** Qui voit cette séance : un geste, enregistré aussitôt, sans lien avec la réponse à la séance. */
export function SessionAudience({ sessionId }: { sessionId: string }) {
  const load = useCallback(async () => {
    const result = await getMySessionVisibility(supabase, sessionId);
    if (result.error) throw result.error;
    return requireSessionVisibility(result.data, sessionId);
  }, [sessionId]);
  const { data, error, retry } = usePrivateRead(load, audienceError);

  if (error)
    return (
      <p className="ak-fine">
        Visibilité indisponible.{' '}
        <button type="button" className="link" onClick={retry}>
          Réessayer
        </button>
      </p>
    );
  return data ? <Choice key={sessionId} initial={data} /> : null;
}

function Choice({ initial }: { initial: SessionVisibility }) {
  const id = useId();
  const [saved, setSaved] = useState(initial);
  // Le choix s'affiche tout de suite, et revient en arrière si le serveur le refuse.
  const [pending, setPending] = useState<{ level: SessionVisibilityLevel | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const level = pending ? pending.level : saved.level;

  async function choose(next: SessionVisibilityLevel | null) {
    if (pending || next === saved.level) return;
    setPending({ level: next });
    setError(null);
    try {
      const result = await setMySessionVisibility(supabase, saved.session_id, next);
      if (result.error) throw result.error;
      setSaved(requireSessionVisibility(result.data, saved.session_id));
    } catch (cause) {
      setError(audienceError(cause));
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="ak-audience">
      <p id={id}>
        <strong>Qui voit cette séance ?</strong>
      </p>
      <div className="ak-pills" role="group" aria-labelledby={id}>
        {AUDIENCES.map((audience) => (
          <button
            key={audience.id}
            type="button"
            className="ak-pill ak-pill-plain"
            aria-pressed={(level ?? saved.usual) === audience.id}
            onClick={() => void choose(audience.id)}
          >
            {audience.label}
          </button>
        ))}
      </div>
      <p className="ak-fine" aria-live="polite">
        {audienceNote(level)}{' '}
        {level !== null && level !== saved.usual ? (
          <button type="button" className="link" onClick={() => void choose(null)}>
            Revenir à mon réglage habituel
          </button>
        ) : null}
      </p>
      {error ? <p role="alert">{error}</p> : null}
    </div>
  );
}
