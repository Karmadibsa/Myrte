import { useEffect, useState, type FormEvent } from 'react';
import { ActionButton, FormGroup, InlineNotice, MyrteFlower, TextFieldRow } from '@myrte/ui';
import { Link } from 'react-router';
import { passwordSchema } from '@myrte/domain';
import { signOutOtherSessions, updatePassword } from '@myrte/database';
import { supabase } from '../lib/supabase';

type Phase = 'checking' | 'ready' | 'no-session' | 'done';

export function UpdatePasswordPage() {
  const [phase, setPhase] = useState<Phase>('checking');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // Le lien reçu par e-mail ouvre une session de récupération : sans elle,
  // le lien a expiré ou a déjà servi.
  useEffect(() => {
    let active = true;
    const resolve = (hasSession: boolean) => {
      if (active)
        setPhase((current) => (current === 'done' ? current : hasSession ? 'ready' : 'no-session'));
    };
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || session) resolve(true);
    });
    const timer = window.setTimeout(() => {
      void supabase.auth
        .getSession()
        .then(({ data: current }) => resolve(Boolean(current.session)));
    }, 600);
    return () => {
      active = false;
      window.clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const parsed = passwordSchema.safeParse(password);
    if (!parsed.success) {
      setError('Le mot de passe doit contenir au moins 10 caractères.');
      return;
    }
    if (password !== confirm) {
      setError('Les deux mots de passe ne sont pas identiques.');
      return;
    }
    if (pending) return;
    setPending(true);
    try {
      const result = await updatePassword(supabase, parsed.data);
      if (result.error) {
        setError('Impossible de modifier le mot de passe. Le lien a peut-être expiré.');
        return;
      }
      // Les autres appareils connectés doivent se reconnecter avec le nouveau mot de passe.
      await signOutOtherSessions(supabase).catch(() => undefined);
      setPassword('');
      setConfirm('');
      setPhase('done');
    } catch {
      setError('Impossible de modifier le mot de passe pour le moment.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="auth">
      <header className="auth-head">
        <MyrteFlower size={48} />
        <h1 id="update-password-title">Nouveau mot de passe</h1>
        <p>Choisis un mot de passe d’au moins 10 caractères.</p>
      </header>
      {phase === 'checking' ? <p role="status">Vérification du lien…</p> : null}
      {phase === 'no-session' ? (
        <>
          <InlineNotice tone="error">
            Ce lien a expiré ou a déjà été utilisé. Demande un nouveau lien.
          </InlineNotice>
          <nav className="auth-links" aria-label="Autres options">
            <Link to="/mot-de-passe-oublie">Recevoir un nouveau lien</Link>
          </nav>
        </>
      ) : null}
      {phase === 'done' ? (
        <>
          <InlineNotice tone="success">
            Mot de passe modifié. Tes autres appareils devront se reconnecter.
          </InlineNotice>
          <nav className="auth-links" aria-label="Suite">
            <Link to="/accueil">Retourner à l’accueil</Link>
          </nav>
        </>
      ) : null}
      {phase === 'ready' ? (
        <form onSubmit={onSubmit} noValidate aria-labelledby="update-password-title">
          <FormGroup>
            <TextFieldRow
              id="new-password"
              label="Nouveau mot de passe"
              type="password"
              autoComplete="new-password"
              maxLength={128}
              value={password}
              onChange={setPassword}
            />
            <TextFieldRow
              id="confirm-password"
              label="Confirmer le mot de passe"
              type="password"
              autoComplete="new-password"
              maxLength={128}
              value={confirm}
              onChange={setConfirm}
            />
          </FormGroup>
          {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
          <ActionButton type="submit" variant="primary" size="l" block busy={pending}>
            {pending ? 'Enregistrement…' : 'Enregistrer'}
          </ActionButton>
        </form>
      ) : null}
    </div>
  );
}
