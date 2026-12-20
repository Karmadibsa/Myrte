/* Après la première séance faite : on explique à quoi servent les notifications, puis on relance
   avec tact si la personne les a refusées. Le refus reste possible et l'appli marche sans. */
import { useEffect, useRef, useState, type JSX } from 'react';
import { BellIcon, Sheet } from '@myrte/ui';
import { useMyrte } from '../model';
import { askNotificationPermission, notificationState, platformHint } from '../notifications';

const AT_KEY = 'myrte.maquette.nudge.at';
const COOLDOWN_MS = 24 * 60 * 60 * 1000;

function dueAgain(): boolean {
  try {
    const at = Number(window.localStorage.getItem(AT_KEY) ?? 0);
    return Date.now() - at > COOLDOWN_MS;
  } catch {
    return false;
  }
}

function enableSteps(): string {
  const p = platformHint();
  if (p === 'ios')
    return 'Réglages de l’iPhone, puis Notifications, puis Myrte, puis « Autoriser ».';
  if (p === 'android')
    return 'Appuie sur l’icône Myrte, « Infos sur l’appli », puis Notifications, puis « Autoriser ».';
  return 'Clique sur le cadenas à gauche de l’adresse, puis autorise les notifications.';
}

export function NotifNudge(): JSX.Element | null {
  const { store, persona, emit } = useMyrte();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState(notificationState);
  const doneCount = store.sessions.filter(
    (s) => s.personaId === persona && s.status.startsWith('completed'),
  ).length;
  /* On ne relance qu'au moment où une séance vient d'être faite, jamais à l'ouverture. */
  const seen = useRef(doneCount);
  useEffect(() => {
    const justDone = doneCount > seen.current;
    seen.current = doneCount;
    const st = notificationState();
    setState(st);
    if (!justDone || st === 'granted' || st === 'unsupported' || !dueAgain()) return;
    /* On attend qu'aucune autre fenêtre ne soit ouverte (ex. « C'était comme prévu ? »). */
    let tries = 0;
    let timer = 0;
    const tryOpen = (): void => {
      tries += 1;
      if (document.querySelector('[role=dialog]') && tries < 8) {
        timer = window.setTimeout(tryOpen, 2500);
        return;
      }
      if (tries < 8) setOpen(true);
    };
    timer = window.setTimeout(tryOpen, 2500);
    return () => window.clearTimeout(timer);
  }, [doneCount]);

  const later = (): void => {
    try {
      window.localStorage.setItem(AT_KEY, String(Date.now()));
    } catch {
      /* stockage indisponible */
    }
    setOpen(false);
  };
  const denied = state === 'denied';
  return (
    <Sheet
      open={open}
      onClose={later}
      kicker="Une chose utile"
      title={denied ? 'Les notifications sont bloquées' : 'Reçois ton Plan B au bon moment'}
      footer={
        denied ? (
          <>
            <button type="button" className="btn soft" onClick={later}>
              Plus tard
            </button>
            <button
              type="button"
              className="btn now"
              onClick={() => {
                const st = notificationState();
                setState(st);
                if (st === 'granted') setOpen(false);
              }}
            >
              J’ai réactivé
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn soft" onClick={later}>
              Plus tard
            </button>
            <button
              type="button"
              className="btn now"
              onClick={async () => {
                const st = await askNotificationPermission();
                emit('notif.asked');
                setState(st);
                if (st === 'granted') setOpen(false);
                else if (st === 'default') later();
              }}
            >
              <BellIcon className="ic" size={18} /> Autoriser les notifications
            </button>
          </>
        )
      }
    >
      <p className="lead">
        Sans notification, ton Plan B ne peut pas te parvenir quand un imprévu arrive, ni le mot
        d’un proche quand tu as un coup de mou.
      </p>
      {denied ? (
        <p className="note warn">Ton navigateur les bloque. Pour les réactiver : {enableSteps()}</p>
      ) : (
        <p className="hint">
          Trois notifications au plus, jamais la nuit. Tu peux dire non : Myrte marche aussi sans.
        </p>
      )}
    </Sheet>
  );
}
