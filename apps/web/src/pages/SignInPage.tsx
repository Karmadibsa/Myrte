import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { signInSchema } from '@myrte/domain';
import { signInWithPassword } from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from '../lib/supabase';

type LocationState = { from?: string };

function safeInternalDestination(value: string | undefined) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/accueil';
  return value;
}

export function SignInPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (user) return <Navigate to="/accueil" replace />;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    const parsed = signInSchema.safeParse({ email: form.get('email'), password: form.get('password') });
    if (!parsed.success) {
      setError('Vérifiez votre adresse e-mail et votre mot de passe.');
      return;
    }
    if (pending) return;
    setPending(true);
    try {
      const result = await signInWithPassword(supabase, parsed.data);
      if (result.error) {
        setError('Connexion impossible. Vérifiez vos informations.');
        return;
      }
      const state = location.state as LocationState | null;
      navigate(safeInternalDestination(state?.from), { replace: true });
    } catch {
      setError('Connexion impossible pour le moment.');
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="signin-title">
      <h1 id="signin-title">Connexion</h1>
      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="email">Adresse e-mail</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="password">Mot de passe</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
        {error ? <p role="alert">{error}</p> : null}
        <button type="submit" disabled={pending}>{pending ? 'Connexion…' : 'Se connecter'}</button>
      </form>
    </section>
  );
}
