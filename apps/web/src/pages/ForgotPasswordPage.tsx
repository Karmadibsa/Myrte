import { Link } from 'react-router';
import { useState, type FormEvent } from 'react';
import { emailSchema } from '@myrte/domain';
import { requestPasswordReset } from '@myrte/database';
import { supabase } from '../lib/supabase';

export function ForgotPasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setStatus(null);
    const email = emailSchema.safeParse(new FormData(event.currentTarget).get('email'));
    if (!email.success) {
      setError('Adresse e-mail invalide.');
      return;
    }
    if (pending) return;
    setPending(true);
    try {
      const result = await requestPasswordReset(
        supabase,
        email.data,
        `${window.location.origin}/nouveau-mot-de-passe`,
      );
      if (result.error) {
        setError('Impossible d’envoyer le lien pour le moment.');
        return;
      }
      setStatus(
        'Si un compte correspond à cette adresse, un lien de réinitialisation a été envoyé.',
      );
    } catch {
      setError('Impossible d’envoyer le lien pour le moment.');
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="auth" aria-labelledby="forgot-title">
      <h1 id="forgot-title">Mot de passe oublié</h1>
      <p className="auth-lead">
        Indiquez votre adresse : nous vous envoyons un lien pour en choisir un nouveau.
      </p>
      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="reset-email">Adresse e-mail</label>
        <input id="reset-email" name="email" type="email" autoComplete="email" required />
        {error ? <p role="alert">{error}</p> : null}
        {status ? <p role="status">{status}</p> : null}
        <button type="submit" disabled={pending}>
          {pending ? 'Envoi…' : 'Envoyer le lien'}
        </button>
      </form>
      <div className="auth-links">
        <Link to="/connexion" className="auth-quiet">
          Retour à la connexion
        </Link>
      </div>
    </section>
  );
}
