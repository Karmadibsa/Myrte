import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Link } from '../app/Link';
import { signOut } from '@myrte/database';
import { LogOutIcon } from '@myrte/ui';
import { useAuth } from '../auth/AuthProvider';
import { publicErrorMessage } from '../lib/user-errors';
import { supabase } from '../lib/supabase';
import { detachBrowserPushForSignOut } from '../notifications/push';
import { getLocalDataRisk } from '../offline/local-data-risk';

/** Déconnexion : prévient seulement s'il reste des saisies que cet appareil est seul à garder. */
export function SignOutSection() {
  const navigate = useNavigate();
  const { user, session } = useAuth();
  const userId = user?.id ?? null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const lock = useRef(false);
  const mounted = useRef(true);
  const current = useRef({ userId, token: session?.access_token });
  current.current = { userId, token: session?.access_token };

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function stillCurrent(owner: string, token: string): Promise<boolean> {
    const same = () =>
      mounted.current && current.current.userId === owner && current.current.token === token;
    if (!same()) return false;
    try {
      const { data, error: sessionError } = await supabase.auth.getSession();
      return (
        same() &&
        !sessionError &&
        data.session?.user.id === owner &&
        data.session.access_token === token
      );
    } catch {
      return false;
    }
  }

  async function onSignOut() {
    const token = session?.access_token;
    if (!userId || !token || lock.current) return;
    const owner = userId;
    lock.current = true;
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      // Fail closed when the local loss estimate cannot be read.
      const risk = await getLocalDataRisk(owner);
      if (!(await stillCurrent(owner, token))) return;
      if (risk.draftCount > 0 || risk.unsyncedCount > 0) {
        const warning = `Ce navigateur contient ${risk.draftCount} brouillon(s) et ${risk.unsyncedCount} saisie(s) non synchronisée(s). La déconnexion les effacera de cet appareil, même si elles n'ont jamais atteint le serveur. Voulez-vous vraiment vous déconnecter ? Vous pouvez d'abord télécharger vos saisies locales depuis « Mes données ».`;
        if (!window.confirm(warning)) {
          setStatus('Déconnexion annulée. Vos saisies locales ont été conservées.');
          return;
        }
      }
      if (!(await stillCurrent(owner, token))) return;
      const pushCleanup = await detachBrowserPushForSignOut();
      if (!(await stillCurrent(owner, token))) return;
      const result = await signOut(supabase);
      if (!mounted.current || (current.current.userId !== owner && current.current.userId !== null))
        return;
      if (result.error) {
        setError(publicErrorMessage(result.error, 'profile'));
        if (!pushCleanup.remoteRevoked || !pushCleanup.browserUnsubscribed)
          setStatus(
            'La déconnexion a échoué, mais Myrte a tenté de détacher les notifications de cet appareil.',
          );
        return;
      }
      navigate('/connexion', { replace: true });
    } catch (cause) {
      if (mounted.current) setError(publicErrorMessage(cause, 'profile'));
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  return (
    <div className="ak-signout">
      {status ? <p role="status">{status}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      <button
        type="button"
        className="btn line wide"
        disabled={busy}
        onClick={() => void onSignOut()}
      >
        <LogOutIcon size={18} /> Se déconnecter
      </button>
      <p className="ak-fine">
        Les saisies hors ligne de cet appareil seront effacées.{' '}
        <Link to="/parametres/donnees">Les télécharger avant</Link>
      </p>
    </div>
  );
}
