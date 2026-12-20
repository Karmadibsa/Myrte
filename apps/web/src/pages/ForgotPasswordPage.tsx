import { useState, type FormEvent } from 'react';
import { ActionButton, FormGroup, InlineNotice, MyrteFlower, TextFieldRow } from '@myrte/ui';
import { Link } from 'react-router';
import { emailSchema } from '@myrte/domain';
import { requestPasswordReset } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { appUrl } from '../lib/base-path';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const parsed = emailSchema.safeParse(email.trim());
    if (!parsed.success) {
      setError('Adresse e-mail invalide.');
      return;
    }
    if (pending) return;
    setPending(true);
    try {
      const result = await requestPasswordReset(
        supabase,
        parsed.data,
        appUrl('/nouveau-mot-de-passe'),
      );
      // Réponse identique que le compte existe ou non (pas d'énumération de comptes).
      // Seule une erreur de limitation ou de transport est signalée.
      if (result.error && (result.error.status === 429 || result.error.status === undefined)) {
        setError('Trop de demandes ou service indisponible. Réessaie dans quelques minutes.');
        return;
      }
      setSent(true);
    } catch {
      setError('Impossible d’envoyer le lien pour le moment.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="auth">
      <header className="auth-head">
        <MyrteFlower size={48} />
        <h1 id="forgot-title">Mot de passe oublié</h1>
        <p>
          Saisis ton adresse e-mail : si un compte existe, tu recevras un lien valable une heure.
        </p>
      </header>
      {sent ? (
        <InlineNotice tone="success">
          Si un compte correspond à cette adresse, un lien de réinitialisation vient d’être envoyé.
          Pense à vérifier tes courriers indésirables.
        </InlineNotice>
      ) : (
        <form onSubmit={onSubmit} noValidate aria-labelledby="forgot-title">
          <FormGroup>
            <TextFieldRow
              id="reset-email"
              label="Adresse e-mail"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={setEmail}
            />
          </FormGroup>
          {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
          <ActionButton type="submit" variant="primary" size="l" block busy={pending}>
            {pending ? 'Envoi…' : 'Envoyer le lien'}
          </ActionButton>
        </form>
      )}
      <nav className="auth-links" aria-label="Autres options">
        <Link to="/connexion">Retour à la connexion</Link>
      </nav>
    </div>
  );
}
