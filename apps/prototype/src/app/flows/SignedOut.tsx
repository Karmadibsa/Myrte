/* Écran déconnecté : se reconnecter, mot de passe oublié (simulé), ou compte supprimé. */
import { useState, type JSX } from 'react';
import { MyrteFlower } from '@myrte/ui';
import { signInDemo } from '../../state/prototype-store';
import { useMyrte } from '../model';

export function SignedOut(): JSX.Element {
  const { store, apply, setUi, resetDemo } = useMyrte();
  const [email, setEmail] = useState(store.authDemo.email);
  const [pwd, setPwd] = useState('');
  const [forgot, setForgot] = useState(false);
  const [err, setErr] = useState('');
  const deleted = store.authDemo.status === 'account_deleted';
  return (
    <div className="mv-app gate" data-feedback-screen="Connexion">
      <div className="lagoon" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="gate-card glass rv">
        <MyrteFlower size={48} anim="enter" />
        {deleted ? (
          <>
            <h1 className="h1">Ton compte est supprimé.</h1>
            <p className="lead">Toutes tes données ont été effacées. Merci d’avoir essayé Myrte.</p>
            <button
              type="button"
              className="btn now big wide"
              onClick={() => {
                resetDemo();
                setUi({ screen: 'vitrine' });
              }}
            >
              Revenir à l’accueil
            </button>
          </>
        ) : forgot ? (
          <>
            <h1 className="h1">Mot de passe oublié</h1>
            <p className="note ok">
              Si un compte existe pour cette adresse, un lien de réinitialisation vient d’être
              envoyé (simulé dans la maquette).
            </p>
            <button type="button" className="btn soft wide" onClick={() => setForgot(false)}>
              Retour à la connexion
            </button>
          </>
        ) : (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || pwd.length < 1) {
                setErr('Indique ton e-mail et ton mot de passe.');
                return;
              }
              apply((s) => signInDemo(s, email), {
                toast: 'Content de te revoir.',
                event: 'auth.signin',
              });
            }}
            noValidate
          >
            <h1 className="h1">Te revoilà.</h1>
            <p className="lead">
              Maquette : n’importe quel mot de passe fonctionne. N’utilise pas un vrai.
            </p>
            <label className="field">
              <span>E-mail</span>
              <input
                className="input"
                type="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="ton@email.fr"
              />
            </label>
            <label className="field">
              <span>Mot de passe</span>
              <input
                className="input"
                type="password"
                value={pwd}
                onChange={(e) => setPwd(e.target.value)}
                autoComplete="current-password"
              />
            </label>
            {err ? (
              <p className="err" role="alert">
                {err}
              </p>
            ) : null}
            <button type="submit" className="btn now big wide">
              Me connecter
            </button>
            <button type="button" className="link" onClick={() => setForgot(true)}>
              Mot de passe oublié ?
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
