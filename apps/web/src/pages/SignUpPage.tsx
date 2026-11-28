import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { signUpSchema } from '@myrte/domain';
import { signUpWithPassword } from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import { safePostAuthDestination } from '../auth/redirect';
import { supabase } from '../lib/supabase';

export function SignUpPage() {
  const { user } = useAuth();
  const location = useLocation();
  const destination = safePostAuthDestination((location.state as { from?: unknown } | null)?.from);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (user) return <Navigate to="/onboarding" replace state={{ returnTo: destination }} />;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setStatus(null);
    const form = new FormData(event.currentTarget);
    const parsed = signUpSchema.safeParse({
      email: form.get('email'),
      password: form.get('password'),
    });
    if (!parsed.success) {
      setError('Utilisez une adresse e-mail valide et un mot de passe d’au moins 10 caractères.');
      return;
    }
    if (pending) return;
    setPending(true);
    try {
      const result = await signUpWithPassword(
        supabase,
        parsed.data,
        `${window.location.origin}/connexion`,
      );
      if (result.error) {
        setError('Création du compte impossible.');
        return;
      }
      setStatus('Compte créé. Vérifiez votre adresse e-mail avant de vous connecter.');
    } catch {
      setError('Création du compte impossible pour le moment.');
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="signup-title">
      <h1 id="signup-title">Créer un compte</h1>
      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="signup-email">Adresse e-mail</label>
        <input id="signup-email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="signup-password">Mot de passe</label>
        <input
          id="signup-password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
        />
        {error ? <p role="alert">{error}</p> : null}
        {status ? <p role="status">{status}</p> : null}
        <button type="submit" disabled={pending}>
          {pending ? 'Création…' : 'Créer mon compte'}
        </button>
      </form>
      <p>
        Votre adresse e-mail sert uniquement à créer et sécuriser votre compte (exécution du
        service). Aucune donnée n’est vendue ni géolocalisée. Consultez la{' '}
        <Link to="/confidentialite">politique de confidentialité</Link> et les{' '}
        <Link to="/cgu">CGU</Link>.
      </p>
      {destination.includes('#invite=') ? (
        <p>
          Après confirmation de votre adresse e-mail, ouvrez de nouveau le lien d’invitation reçu si
          votre navigateur ne l’a pas conservé.
        </p>
      ) : null}
      <p>
        <Link to="/connexion" state={{ from: destination }}>
          Déjà inscrit ? Se connecter
        </Link>
      </p>
    </section>
  );
}
