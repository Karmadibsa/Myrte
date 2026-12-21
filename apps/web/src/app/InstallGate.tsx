import { useEffect, useState, type ReactNode } from 'react';
import { recordInstallEvent } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { DownloadIcon, MoreHorizontalIcon, SmartphoneIcon } from '@myrte/ui';
import { installPlatform, type InstallPlatform } from './install-gate';

/** Pictogrammes d'iOS : la personne doit reconnaître exactement ce qu'elle voit dans Safari. */
function IosIcon({ d }: { d: string }) {
  return (
    <svg
      className="ak-inline-ic"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}
const IOS_SHARE = 'M12 15V3m0 0L8.5 6.5M12 3l3.5 3.5M8 10H6v11h12V10h-2';
const IOS_ADD =
  'M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zM12 8v8M8 12h8';

const STEPS: Record<Exclude<InstallPlatform, 'in-app'>, ReactNode[]> = {
  ios: [
    <>
      Dans Safari, touchez <IosIcon d={IOS_SHARE} /> <b>Partager</b>.
    </>,
    <>
      Choisissez <IosIcon d={IOS_ADD} /> <b>Sur l’écran d’accueil</b>.
    </>,
    <>
      Touchez <b>Ajouter</b>, puis ouvrez Myrte depuis son icône.
    </>,
  ],
  android: [
    <>
      Dans Chrome, touchez <MoreHorizontalIcon size={18} className="ak-inline-ic ak-upright" />{' '}
      <b>Menu</b>, en haut à droite.
    </>,
    <>
      Choisissez <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.
    </>,
    <>Confirmez, puis ouvrez Myrte depuis son icône.</>,
  ],
  other: [
    <>Ouvrez le menu de votre navigateur.</>,
    <>
      Choisissez <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.
    </>,
    <>Ouvrez ensuite Myrte depuis son icône.</>,
  ],
};

interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// Le navigateur propose l'installation très tôt, parfois avant l'affichage de cet écran.
let offered: InstallPromptEvent | null = null;
if (typeof window !== 'undefined')
  window.addEventListener('beforeinstallprompt', (event) => {
    offered = event as InstallPromptEvent;
  });

/** Écran affiché à la place de l'appli sur téléphone tant que Myrte n'est pas installée. */
export function InstallGate() {
  const platform = installPlatform(navigator.userAgent);
  const [copied, setCopied] = useState<boolean | null>(null);
  const [canPrompt, setCanPrompt] = useState(offered !== null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const onOffer = () => setCanPrompt(true);
    const onInstalled = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', onOffer);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onOffer);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function onInstall() {
    const event = offered;
    // Une proposition ne sert qu'une fois : après un refus, les étapes prennent le relais.
    offered = null;
    setCanPrompt(false);
    if (!event) return;
    try {
      await event.prompt();
      if ((await event.userChoice).outcome === 'accepted') setInstalled(true);
    } catch {
      // Les étapes manuelles restent affichées.
    }
  }

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  // Une fois par affichage : compteur agrégé et anonyme, sans identifiant (migration 0135).
  useEffect(() => {
    void recordInstallEvent(supabase, 'gate_shown').then(
      () => undefined,
      () => undefined,
    );
  }, []);
  return (
    <section className="ak-gate ak-install" aria-labelledby="install-title">
      <span className="ak-gate-ic" aria-hidden="true">
        <SmartphoneIcon size={28} />
      </span>
      <h1 id="install-title" className="h1">
        Installez Myrte sur votre téléphone
      </h1>
      <p className="ak-gate-lead">
        Sur téléphone, Myrte s’utilise comme une vraie application, pour vous proposer votre Plan B
        au bon moment.
      </p>
      {installed ? (
        <p role="status" className="ak-gate-note">
          <b>Myrte est installée.</b> Ouvrez-la depuis son icône, sur votre écran d’accueil.
        </p>
      ) : platform === 'in-app' ? (
        <>
          <p role="note" className="ak-gate-note">
            <b>Ce navigateur intégré ne peut pas installer Myrte.</b> Copiez le lien, puis ouvrez-le
            dans Safari ou Chrome.
          </p>
          <button type="button" className="btn now big wide" onClick={() => void onCopy()}>
            Copier le lien
          </button>
          {copied === true ? <p role="status">Lien copié.</p> : null}
          {copied === false ? (
            <p role="alert">
              La copie n’a pas marché. Voici l’adresse : {window.location.host}
              {window.location.pathname}
            </p>
          ) : null}
        </>
      ) : canPrompt ? (
        <button type="button" className="btn now big wide" onClick={() => void onInstall()}>
          <DownloadIcon size={20} /> Installer Myrte
        </button>
      ) : (
        <ol className="ak-steps">
          {STEPS[platform].map((step, index) => (
            <li key={index}>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
