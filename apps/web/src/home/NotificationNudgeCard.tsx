import { useState } from 'react';
import { Link } from 'react-router';
import { installPlatform, readInstallEnv } from '../app/install-gate';
import { pushSupportState } from '../notifications/push';
import { nudgeToShow, readLastDismissed, writeDismissed } from '../notifications/nudge';

function unblockSteps(): string {
  const platform = installPlatform(navigator.userAgent);
  if (platform === 'ios')
    return 'Réglages de l’iPhone, puis Notifications, puis Myrte, puis « Autoriser les notifications ».';
  if (platform === 'android')
    return 'Appuyez longuement sur l’icône Myrte, « Infos sur l’appli », puis Notifications, puis « Autoriser ».';
  return 'Dans les réglages du navigateur, autorisez les notifications pour ce site.';
}

/** Carte d'accueil : pourquoi activer les notifications, sans insister plus d'une fois par jour. */
export function NotificationNudgeCard() {
  const [hidden, setHidden] = useState(false);
  const [now] = useState(() => Date.now());
  const env = readInstallEnv('/accueil');
  const kind = nudgeToShow({
    permission: pushSupportState(),
    phone: env.phone,
    standalone: env.standalone,
    lastDismissedAt: readLastDismissed(),
    now,
  });
  if (!kind || hidden) return null;
  return (
    <section aria-labelledby="nudge-title">
      <h2 id="nudge-title">Recevoir votre Plan B au bon moment</h2>
      <p>
        Sans notification, votre Plan B ne peut pas vous parvenir quand un imprévu arrive, ni le mot
        d’un proche quand vous avez un coup de mou. Trois notifications au plus, jamais la nuit.
        Vous pouvez refuser : Myrte fonctionne aussi sans.
      </p>
      {kind === 'blocked' ? (
        <p role="note">Elles sont bloquées. Pour les réactiver : {unblockSteps()}</p>
      ) : null}
      <p>
        {kind === 'ask' ? (
          <Link className="btn now" to="/parametres/notifications">
            Activer les notifications
          </Link>
        ) : null}{' '}
        <button
          type="button"
          className="btn soft"
          onClick={() => {
            writeDismissed(Date.now());
            setHidden(true);
          }}
        >
          Plus tard
        </button>
      </p>
    </section>
  );
}
