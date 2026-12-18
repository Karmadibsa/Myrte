import { useState, type FormEvent } from 'react';
import { queueCircleInviteEmail } from '@myrte/database';
import { supabase } from '../lib/supabase';

/** Envoie l'invitation privée par e-mail, uniquement à la demande de la personne. */
export function InviteByEmail({ token }: { token: string }) {
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    setStatus(null);
    setPending(true);
    try {
      const result = await queueCircleInviteEmail(supabase, token, email.trim());
      if (result.error) {
        setError(
          result.error.message?.includes('rate_limited')
            ? 'Vous avez atteint la limite de 5 invitations par e-mail sur 24 heures.'
            : 'Adresse invalide ou envoi impossible pour le moment.',
        );
        return;
      }
      setStatus('Invitation envoyée. Le lien ne fonctionne qu’une fois.');
      setEmail('');
    } catch {
      setError('Envoi impossible pour le moment.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Envoyer l’invitation par e-mail">
      <label htmlFor="invite-email">Envoyer le lien par e-mail à un proche</label>
      <input
        id="invite-email"
        type="email"
        inputMode="email"
        autoComplete="off"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {error ? <p role="alert">{error}</p> : null}
      {status ? <p role="status">{status}</p> : null}
      <button type="submit" disabled={pending || email.trim().length < 5}>
        {pending ? 'Envoi…' : 'Envoyer l’invitation'}
      </button>
      <p>L’adresse n’est pas conservée après l’envoi.</p>
    </form>
  );
}
