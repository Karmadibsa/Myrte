import { useState, type FormEvent } from 'react';
import { ActionButton, FormGroup, InlineNotice, MyrteFlower, TextFieldRow } from '@myrte/ui';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { signInSchema } from '@myrte/domain';
import { signInWithPassword } from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from '../lib/supabase';

import { safePostAuthDestination } from '../auth/redirect';

type LocationState = { from?: string };

export function SignInPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();

  const locationState = location.state as LocationState | null;
  const destination = safePostAuthDestination(locationState?.from);
  if (user) return <Navigate to={destination} replace />;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setEmailError(undefined);
    setPasswordError(undefined);
    const parsed = signInSchema.safeParse({ email: email.trim(), password });
    if (!parsed.success) {
<<<<<<< HEAD
      const badEmail = !signInSchema.shape.email.safeParse(email.trim()).success;
      if (badEmail) setEmailError('Saisissez une adresse e-mail valide.');
      else setPasswordError('Saisissez votre mot de passe.');
      document.getElementById(badEmail ? 'email' : 'password')?.focus();
=======
      setError('Vérifiez votre adresse e-mail et votre mot de passe.');
>>>>>>> origin/dev
      return;
    }
    if (pending) return;
    setPending(true);
    try {
      const result = await signInWithPassword(supabase, parsed.data);
      if (result.error) {
        setError('Connexion impossible. Vérifiez votre adresse et votre mot de passe.');
        return;
      }
      navigate(destination, { replace: true });
    } catch {
      setError('Connexion impossible pour le moment. Réessayez dans un instant.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="auth">
      <header className="auth-head">
        <MyrteFlower size={48} />
        <h1 id="signin-title">Connexion</h1>
        <p>Bon retour. Retrouvez votre semaine à votre rythme.</p>
      </header>
      <form onSubmit={onSubmit} noValidate aria-labelledby="signin-title">
        <FormGroup>
          <TextFieldRow
            id="email"
            label="Adresse e-mail"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={setEmail}
            {...(emailError ? { error: emailError } : {})}
          />
          <TextFieldRow
            id="password"
            label="Mot de passe"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={setPassword}
            {...(passwordError ? { error: passwordError } : {})}
          />
        </FormGroup>
        {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
        <ActionButton type="submit" variant="primary" size="l" block busy={pending}>
          {pending ? 'Connexion…' : 'Se connecter'}
        </ActionButton>
      </form>
      <nav className="auth-links" aria-label="Autres options">
        <Link to="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
        <p>
          Pas encore de compte ?{' '}
          <Link to="/inscription" state={{ from: destination }}>
            Créer un compte
          </Link>
        </p>
      </nav>
    </div>
  );
}
