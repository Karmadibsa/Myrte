import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { deleteMyAccount, signOut } from '@myrte/database';
import { supabase } from '../lib/supabase';

/** Suppression du compte en deux temps, sans texte culpabilisant. */
export function DeleteAccountSection() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || confirmation !== 'SUPPRIMER') return;
    setPending(true);
    setError(null);
    try {
      const result = await deleteMyAccount(supabase, confirmation);
      if (result.error) {
        setError(
          result.error.message?.includes('admin_account_not_self_deletable')
            ? 'Un compte administrateur ne peut pas être supprimé ici.'
            : 'La suppression n’a pas pu aboutir. Votre compte est intact.',
        );
        return;
      }
      await signOut(supabase).catch(() => undefined);
      navigate('/connexion', { replace: true });
    } catch {
      setError('La suppression n’a pas pu aboutir. Votre compte est intact.');
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="ak-block ak-danger" aria-labelledby="delete-account-title">
      <h2 id="delete-account-title" className="h3">
        Supprimer mon compte
      </h2>
      {open ? (
        <>
          <p>
            Votre profil, vos séances, vos objectifs, votre poids, vos publications, vos photos, vos
            relations et vos réponses à l’étude sont effacés immédiatement. Les sauvegardes
            techniques sont purgées à leur rotation, au plus tard un mois après la demande.
          </p>
          <form className="ak-form" onSubmit={onSubmit} noValidate>
            <div className="ak-field">
              <label htmlFor="delete-confirmation">Pour confirmer, écrivez SUPPRIMER</label>
              <input
                id="delete-confirmation"
                autoComplete="off"
                autoCapitalize="characters"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
              />
            </div>
            {error ? <p role="alert">{error}</p> : null}
            <button
              type="submit"
              className="btn ak-danger-btn"
              disabled={pending || confirmation !== 'SUPPRIMER'}
            >
              {pending ? 'Suppression…' : 'Supprimer définitivement mon compte'}
            </button>
            <button
              type="button"
              className="btn line"
              disabled={pending}
              onClick={() => {
                setOpen(false);
                setConfirmation('');
                setError(null);
              }}
            >
              Annuler
            </button>
          </form>
        </>
      ) : (
        <>
          <p>La suppression est définitive : pensez à exporter vos données avant.</p>
          <button type="button" className="btn line" onClick={() => setOpen(true)}>
            Supprimer mon compte
          </button>
        </>
      )}
    </section>
  );
}
