/* Sur un vrai téléphone, Myrte s'utilise installé (PWA) : plein écran, hors ligne, notifications.
   Une sortie discrète reste possible pour les navigateurs qui ne savent pas installer
   (Messenger, Instagram…), sinon ces testeurs seraient bloqués. */
import { useEffect, useState, type JSX } from 'react';
import { DownloadIcon, MyrteFlower, ShareIcon, PlusIcon, MoreHorizontalIcon } from '@myrte/ui';
import { isInAppBrowser, platformHint } from '../notifications';
import { useMyrte } from '../model';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
let deferred: InstallPromptEvent | null = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
  });
}

export function InstallSteps({ platform }: { platform: 'ios' | 'android' | 'other' }): JSX.Element {
  const [canPrompt, setCanPrompt] = useState(Boolean(deferred));
  const [done, setDone] = useState(false);
  useEffect(() => {
    const on = (): void => setCanPrompt(true);
    window.addEventListener('beforeinstallprompt', on);
    const installed = (): void => setDone(true);
    window.addEventListener('appinstalled', installed);
    return () => {
      window.removeEventListener('beforeinstallprompt', on);
      window.removeEventListener('appinstalled', installed);
    };
  }, []);
  if (done)
    return <p className="note ok">Myrte est installé. Ouvre-le depuis ton écran d’accueil.</p>;
  if (isInAppBrowser())
    return (
      <p className="note warn">
        Tu es dans le navigateur d’une autre appli. Ouvre ce lien dans{' '}
        {platform === 'ios' ? 'Safari' : 'Chrome'} (menu{' '}
        <MoreHorizontalIcon className="ic inline" size={14} /> puis « Ouvrir dans le navigateur »).
      </p>
    );
  if (canPrompt && deferred)
    return (
      <button
        type="button"
        className="btn now big"
        onClick={async () => {
          await deferred?.prompt();
          const r = await deferred?.userChoice;
          if (r?.outcome === 'accepted') setDone(true);
          deferred = null;
          setCanPrompt(false);
        }}
      >
        <DownloadIcon className="ic" size={18} /> Installer Myrte
      </button>
    );
  return platform === 'ios' ? (
    <ol className="howto">
      <li>
        <i>1</i>
        <span>
          Dans Safari, touche <ShareIcon className="ic inline" size={15} /> <b>Partager</b>.
        </span>
      </li>
      <li>
        <i>2</i>
        <span>
          Choisis <PlusIcon className="ic inline" size={15} /> <b>Sur l’écran d’accueil</b>.
        </span>
      </li>
      <li>
        <i>3</i>
        <span>Ouvre Myrte depuis son icône.</span>
      </li>
    </ol>
  ) : (
    <ol className="howto">
      <li>
        <i>1</i>
        <span>
          Ouvre le menu <MoreHorizontalIcon className="ic inline" size={15} /> du navigateur.
        </span>
      </li>
      <li>
        <i>2</i>
        <span>
          Touche <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.
        </span>
      </li>
      <li>
        <i>3</i>
        <span>Ouvre Myrte depuis son icône.</span>
      </li>
    </ol>
  );
}

export function InstallGate(): JSX.Element {
  const { setUi, emit } = useMyrte();
  useEffect(() => {
    emit('install.gate_shown');
    // une seule fois à l'affichage de l'écran
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="gate" data-feedback-screen="Installation">
      <div className="lagoon" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="gate-card glass rv">
        <MyrteFlower size={56} anim="enter" />
        <h1 className="h1">Installe Myrte sur ton téléphone</h1>
        <p className="lead">
          Pour recevoir ton Plan B au bon moment : sur mobile, Myrte s’utilise comme une vraie
          appli, en plein écran, sans réseau, avec les notifications.
        </p>
        <InstallSteps platform={platformHint()} />
        {window.isSecureContext ? null : (
          <>
            <p className="hint">
              Cette adresse n’est pas sécurisée (test local) : l’installation est impossible ici.
            </p>
            <button type="button" className="link" onClick={() => setUi({ installBypass: true })}>
              Continuer quand même pour tester
            </button>
          </>
        )}
      </div>
    </div>
  );
}
