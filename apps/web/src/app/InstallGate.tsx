import { useEffect, useState } from 'react';
import { recordInstallEvent } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { SmartphoneIcon } from '@myrte/ui';
import { installPlatform, type InstallPlatform } from './install-gate';

const STEPS: Record<Exclude<InstallPlatform, 'in-app'>, string[]> = {
  ios: [
    'Dans Safari, touchez le bouton Partager (le carré avec une flèche vers le haut).',
    'Choisissez « Sur l’écran d’accueil ».',
    'Touchez « Ajouter », puis ouvrez Myrte depuis son icône.',
  ],
  android: [
    'Dans Chrome, touchez le menu (les trois points).',
    'Choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».',
    'Confirmez, puis ouvrez Myrte depuis son icône.',
  ],
  other: [
    'Ouvrez le menu de votre navigateur.',
    'Choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».',
    'Ouvrez ensuite Myrte depuis son icône.',
  ],
};

/** Écran affiché à la place de l'appli sur téléphone tant que Myrte n'est pas installée. */
export function InstallGate() {
  const platform = installPlatform(navigator.userAgent);
  const [copied, setCopied] = useState(false);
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
        Pour recevoir votre Plan B au bon moment : sur téléphone, Myrte s’utilise comme une vraie
        application, en plein écran, avec les notifications.
      </p>
      {platform === 'in-app' ? (
        <>
          <p role="note">
            Ce navigateur intégré ne peut pas installer Myrte. Ouvrez ce lien dans Safari ou Chrome.
          </p>
          <button
            type="button"
            className="btn now big wide"
            onClick={() => {
              void navigator.clipboard
                ?.writeText(window.location.href)
                .then(() => setCopied(true))
                .catch(() => setCopied(false));
            }}
          >
            Copier le lien
          </button>
          {copied ? <p role="status">Lien copié.</p> : null}
        </>
      ) : (
        <ol className="ak-steps">
          {STEPS[platform].map((step) => (
            <li key={step}>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
