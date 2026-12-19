import { useEffect, useState } from 'react';
import { leaveWaitlist } from '@myrte/database';
import { supabase } from '../lib/supabase';

type Phase = 'ready' | 'working' | 'done' | 'error' | 'invalid';

const TOKEN_PATTERN = /^[0-9a-f-]{36}$/;

function tokenFromHash(): string | null {
  const value = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('token');
  return value && TOKEN_PATTERN.test(value) ? value : null;
}

/** Page publique ouverte depuis le lien de l'e-mail d'ouverture : retire la personne de la liste d'attente. */
export function LeaveWaitlistPage() {
  const [token] = useState(tokenFromHash);
  const [phase, setPhase] = useState<Phase>(token ? 'ready' : 'invalid');

  useEffect(() => {
    // Le jeton ne doit pas rester dans l'historique ni dans les journaux de navigation.
    if (token) window.history.replaceState(null, '', window.location.pathname);
  }, [token]);

  async function leave() {
    if (!token) return;
    setPhase('working');
    const { error } = await leaveWaitlist(supabase, token);
    setPhase(error ? 'error' : 'done');
  }

  return (
    <section aria-labelledby="leave-waitlist-title">
      <h1 id="leave-waitlist-title">Quitter la liste d’attente</h1>
      {phase === 'invalid' ? (
        <p role="alert">
          Ce lien n’est pas valide. Utilise le lien reçu dans l’e-mail d’ouverture.
        </p>
      ) : null}
      {phase === 'ready' || phase === 'working' || phase === 'error' ? (
        <>
          <p>
            Tu ne recevras plus de message de Myrte à ce sujet, et ton adresse sera effacée de la
            liste d’attente.
          </p>
          {phase === 'error' ? (
            <p role="alert">Impossible de te retirer pour le moment. Réessaie dans un instant.</p>
          ) : null}
          <button type="button" disabled={phase === 'working'} onClick={() => void leave()}>
            {phase === 'working' ? 'Retrait en cours…' : 'Confirmer et quitter la liste'}
          </button>
        </>
      ) : null}
      {phase === 'done' ? (
        <p role="status">C’est fait : ton adresse a été retirée de la liste d’attente.</p>
      ) : null}
    </section>
  );
}
