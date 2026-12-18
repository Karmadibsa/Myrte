import { useState, type FormEvent } from 'react';
import { passwordSchema } from '@myrte/domain';
import { updatePassword } from '@myrte/database';
import { supabase } from '../lib/supabase';

export function UpdatePasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setStatus(null);
    const password = passwordSchema.safeParse(new FormData(event.currentTarget).get('password'));
    if (!password.success) {
      setError('Le mot de passe doit contenir au moins 10 caractères.');
      return;
    }
    if (pending) return;
    setPending(true);
    try {
      const result = await updatePassword(supabase, password.data);
      if (result.error) {
        setError('Impossible de modifier le mot de passe. Le lien a peut-être expiré.');
        return;
      }
      setStatus('Mot de passe modifié. Vous pouvez poursuivre.');
    } catch {
      setError('Impossible de modifier le mot de passe pour le moment.');
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="auth" aria-labelledby="update-password-title">
      <h1 id="update-password-title">Choisir un nouveau mot de passe</h1>
      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="new-password">Nouveau mot de passe</label>
        <input
          id="new-password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
        />
        {error ? <p role="alert">{error}</p> : null}
        {status ? <p role="status">{status}</p> : null}
        <button type="submit" disabled={pending}>
          {pending ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </form>
    </section>
  );
}
