import { useEffect, useState } from 'react';
import { Link } from '../app/Link';
import { supabase } from '../lib/supabase';
import { leaveWaitlist, readLeaveToken } from '../waitlist/leave';

type Phase = 'ready' | 'pending' | 'left' | 'invalid' | 'unavailable';

/**
 * Désinscription de la liste d'attente (lien des e-mails). Le jeton vient du fragment de l'adresse,
 * puis l'adresse est nettoyée. La suppression ne part que sur un clic : un lien ouvert par un
 * antivirus ou un aperçu de messagerie ne désinscrit personne.
 */
export function WaitlistLeavePage() {
  // Lu une seule fois au premier rendu : l'effet (rejoué en mode strict) nettoie l'adresse ensuite.
  const [token] = useState(() => readLeaveToken(window.location.hash));
  const [phase, setPhase] = useState<Phase>(token ? 'ready' : 'invalid');

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  async function onLeave() {
    if (!token || phase === 'pending') return;
    setPhase('pending');
    setPhase(await leaveWaitlist(supabase, token));
  }

  return (
    <section className="ak-gate" aria-labelledby="waitlist-leave-title">
      {phase === 'left' ? (
        <>
          <header className="ak-gate-head">
            <h1 id="waitlist-leave-title">C’est fait</h1>
            <p role="status">
              Votre adresse est supprimée de la liste d’attente de Myrte. Vous ne recevrez plus de
              message à ce sujet.
            </p>
          </header>
        </>
      ) : phase === 'invalid' ? (
        <>
          <header className="ak-gate-head">
            <h1 id="waitlist-leave-title">Ce lien ne fonctionne pas</h1>
            <p role="alert">
              Le lien est incomplet ou abîmé. Rouvrez le lien depuis votre e-mail, en entier.
            </p>
          </header>
        </>
      ) : (
        <>
          <header className="ak-gate-head">
            <h1 id="waitlist-leave-title">Quitter la liste d’attente</h1>
            <p>
              Vous ne recevrez plus de message de Myrte à propos de l’ouverture des inscriptions, et
              votre adresse sera supprimée.
            </p>
          </header>
          {phase === 'unavailable' ? (
            <p role="alert">Le service ne répond pas pour le moment. Réessayez dans un instant.</p>
          ) : null}
          <button
            type="button"
            className="btn now big"
            onClick={() => void onLeave()}
            disabled={phase === 'pending'}
          >
            {phase === 'pending'
              ? 'Suppression…'
              : phase === 'unavailable'
                ? 'Réessayer'
                : 'Quitter la liste d’attente'}
          </button>
        </>
      )}
      <nav className="ak-gate-links" aria-label="Autres options">
        <Link to="/connexion">Aller à la connexion</Link>
      </nav>
    </section>
  );
}
