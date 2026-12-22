import { useState, type FormEvent } from 'react';
import { ActionButton, FormGroup, InlineNotice, SendIcon, TextFieldRow } from '@myrte/ui';
import { Navigate, useLocation } from 'react-router';
import { Link } from '../app/Link';
import { signUpSchema } from '@myrte/domain';
import { signUpWithPassword } from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import { ResendConfirmation } from '../auth/ResendConfirmation';
import { safePostAuthDestination } from '../auth/redirect';
import { supabase } from '../lib/supabase';
import { appUrl } from '../lib/base-path';

export function SignUpPage() {
  const { user } = useAuth();
  const location = useLocation();
  const destination = safePostAuthDestination((location.state as { from?: unknown } | null)?.from);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (user) return <Navigate to="/onboarding" replace state={{ returnTo: destination }} />;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setStatus(null);
    setEmailError(undefined);
    setPasswordError(undefined);
    const parsed = signUpSchema.safeParse({ email, password });
    if (!parsed.success) {
      const badEmail = !signUpSchema.shape.email.safeParse(email).success;
      const badPassword = !signUpSchema.shape.password.safeParse(password).success;
      if (badEmail) setEmailError('Saisissez une adresse e-mail valide.');
      if (badPassword) setPasswordError('Choisissez un mot de passe d’au moins 10 caractères.');
      document.getElementById(badEmail ? 'signup-email' : 'signup-password')?.focus();
      return;
    }
    if (pending) return;
    setPending(true);
    try {
      const result = await signUpWithPassword(supabase, parsed.data, appUrl('/connexion'));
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

  const inviteNote = destination.includes('#invite=') ? (
    <p className="ak-gate-fine">
      Après confirmation de votre adresse e-mail, ouvrez de nouveau le lien d’invitation reçu si
      votre navigateur ne l’a pas conservé.
    </p>
  ) : null;

  if (status)
    return (
      <div className="ak-gate">
        <header className="ak-gate-head">
          <span className="ak-gate-ic" aria-hidden="true">
            <SendIcon size={26} />
          </span>
          <h1>Vérifiez votre boîte mail</h1>
        </header>
        <InlineNotice tone="success">{status}</InlineNotice>
        <p className="ak-gate-lead">
          Le lien de confirmation part vers <b data-user-content>{email}</b>. Pensez à regarder dans
          les courriers indésirables.
        </p>
        {inviteNote}
        <Link className="btn now big wide" to="/connexion" state={{ from: destination }}>
          Se connecter
        </Link>
        <ResendConfirmation email={email} waitFirst />
      </div>
    );

  return (
    <div className="ak-gate">
      <header className="ak-gate-head">
        <h1 id="signup-title">Créer un compte</h1>
      </header>
      <aside className="ak-gate-note" aria-label="Information préalable">
        <p>
          <b>Avant de créer votre compte.</b> Myrte accompagne une étude de recherche (mémoire de
          MBA2 EPITECH, responsable : Axel Momper). Elle est facultative et ne vous est proposée
          qu’après la création du compte, avec la notice d’information complète et deux cases à
          cocher, jamais pré-cochées. Sans elle, vous gardez exactement le même accès.
        </p>
      </aside>
      <form onSubmit={onSubmit} noValidate aria-labelledby="signup-title">
        <FormGroup>
          <TextFieldRow
            id="signup-email"
            label="Adresse e-mail"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={setEmail}
            {...(emailError ? { error: emailError } : {})}
          />
          <TextFieldRow
            id="signup-password"
            label="Mot de passe"
            hint={password.length >= 10 ? 'Longueur suffisante.' : 'Au moins 10 caractères.'}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            {...(passwordError ? { error: passwordError } : {})}
          />
        </FormGroup>
        {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
        <ActionButton type="submit" variant="primary" size="l" block busy={pending}>
          {pending ? 'Création…' : 'Créer mon compte'}
        </ActionButton>
      </form>
      <p className="ak-gate-fine">
        Votre adresse e-mail sert uniquement à créer et sécuriser votre compte (exécution du
        service). Aucune donnée n’est vendue ni géolocalisée. Consultez la{' '}
        <Link to="/confidentialite">politique de confidentialité</Link> et les{' '}
        <Link to="/cgu">CGU</Link>.
      </p>
      {inviteNote}
      <nav className="ak-gate-links" aria-label="Autres options">
        <Link to="/connexion" state={{ from: destination }}>
          Déjà inscrit ? Se connecter
        </Link>
      </nav>
    </div>
  );
}
