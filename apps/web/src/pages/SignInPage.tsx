import { useState, type FormEvent } from 'react';
import { ActionButton, FormGroup, InlineNotice, TextFieldRow } from '@myrte/ui';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { Link } from '../app/Link';
import { signInSchema } from '@myrte/domain';
import { signInWithPassword } from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from '../lib/supabase';

import { isEmailNotConfirmed, isExpiredLinkHash } from '../auth/confirmation';
import { ResendConfirmation } from '../auth/ResendConfirmation';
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
  const [confirm, setConfirm] = useState<'unconfirmed' | 'expired' | null>(() =>
    isExpiredLinkHash(location.hash) ? 'expired' : null,
  );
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
      const badEmail = !signInSchema.shape.email.safeParse(email.trim()).success;
      if (badEmail) setEmailError('Saisissez une adresse e-mail valide.');
      else setPasswordError('Saisissez votre mot de passe.');
      document.getElementById(badEmail ? 'email' : 'password')?.focus();
      return;
    }
    if (pending) return;
    setPending(true);
    try {
      const result = await signInWithPassword(supabase, parsed.data);
      if (result.error) {
        if (isEmailNotConfirmed(result.error)) {
          setConfirm('unconfirmed');
          return;
        }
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
    <div className="ak-gate">
      <header className="ak-gate-head">
        <h1 id="signin-title">Connexion</h1>
        {confirm ? null : <p>Bon retour. Retrouvez votre semaine.</p>}
      </header>
      {confirm === 'expired' ? (
        <InlineNotice tone="error">
          Ce lien de confirmation a expiré ou a déjà servi. Si votre adresse est déjà confirmée,
          connectez-vous. Sinon, saisissez votre adresse et demandez un nouvel e-mail.
        </InlineNotice>
      ) : null}
      {confirm === 'unconfirmed' ? (
        <InlineNotice tone="error">
          Votre adresse e-mail n’est pas encore confirmée. Ouvrez le lien reçu par e-mail, ou
          demandez-en un nouveau.
        </InlineNotice>
      ) : null}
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
      {confirm ? <ResendConfirmation email={email} /> : null}
      <nav className="ak-gate-links" aria-label="Autres options">
        <Link to="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
        <p className="ak-gate-or">Pas encore de compte ?</p>
        <Link className="btn soft big wide" to="/bienvenue" state={{ from: destination }}>
          Créer un compte
        </Link>
      </nav>
    </div>
  );
}
