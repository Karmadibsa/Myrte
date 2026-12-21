import { useCallback, useEffect, useState } from 'react';
import { getMyBlockedUsers, unblockUser } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { socialErrorMessage } from '../lib/social-errors';
import { publicErrorMessage } from '../lib/user-errors';

type Blocked = { blocked_user_id: string; display_name: string; blocked_at: string };

/** Personnes bloquées : la liste vit dans Confidentialité, pas au milieu des échanges du Cercle. */
export function BlockedPeople() {
  const [people, setPeople] = useState<Blocked[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const result = await getMyBlockedUsers(supabase);
      if (result.error) throw result.error;
      setPeople((result.data ?? []) as Blocked[]);
      setError(null);
    } catch (cause) {
      setError(publicErrorMessage(cause, 'social'));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function unblock(id: string) {
    if (busy) return;
    setBusy(true);
    setStatus(null);
    try {
      const result = await unblockUser(supabase, id);
      if (result.error) throw result.error;
      setStatus('Personne débloquée.');
    } catch (cause) {
      setError(socialErrorMessage(cause));
    } finally {
      await load();
      setBusy(false);
    }
  }

  return (
    <section className="ak-block" aria-labelledby="blocked-title">
      <h2 id="blocked-title" className="h3">
        Personnes bloquées
      </h2>
      {error ? <p role="alert">{error}</p> : null}
      {status ? <p role="status">{status}</p> : null}
      {people === null ? (
        error ? null : (
          <p>Chargement…</p>
        )
      ) : people.length === 0 ? (
        <p>Vous n’avez bloqué personne.</p>
      ) : (
        <ul className="ak-list">
          {people.map((blocked) => (
            <li key={blocked.blocked_user_id} className="ak-row">
              <span>
                {blocked.display_name}
                <small>Bloqué le {new Date(blocked.blocked_at).toLocaleDateString('fr-FR')}</small>
              </span>
              <button
                type="button"
                className="btn soft"
                disabled={busy}
                onClick={() => void unblock(blocked.blocked_user_id)}
              >
                Débloquer
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
