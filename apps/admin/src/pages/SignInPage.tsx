import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { signInSchema } from '@myrte/domain';
import { signInWithPassword } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';

export function SignInPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  if (user) return <Navigate to="/" replace />;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    const parsed = signInSchema.safeParse({
      email: form.get('email'),
      password: form.get('password'),
    });
    if (!parsed.success) {
      setError('Informations de connexion invalides.');
      return;
    }
    if (pending) return;
    setPending(true);
    try {
      const result = await signInWithPassword(supabase, parsed.data);
      if (result.error) {
        setError('Connexion impossible.');
        return;
      }
      navigate('/', { replace: true });
    } catch {
      setError('Connexion impossible pour le moment.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main id="main-content">
      <section aria-labelledby="admin-signin-title">
        <h1 id="admin-signin-title">Connexion administration</h1>
        <form onSubmit={onSubmit} noValidate>
          <label htmlFor="admin-email">Adresse e-mail</label>
          <input id="admin-email" name="email" type="email" autoComplete="email" required />
          <label htmlFor="admin-password">Mot de passe</label>
          <input
            id="admin-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
          {error ? <p role="alert">{error}</p> : null}
          <button type="submit" disabled={pending}>
            {pending ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>
      </section>
    </main>
  );
}
