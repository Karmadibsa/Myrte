/* Coque de l'application : barre du haut (Coup de mou et Bug ou idée toujours accessibles),
   vue courante avec transition, navigation en goutte à 5 entrées, messages avec Annuler. */
import { useEffect, useLayoutEffect, useState, type JSX } from 'react';
import {
  BarsNavIcon,
  BatteryLowIcon,
  BugIcon,
  ChoiceChips,
  CircleNavIcon,
  HomeTodayIcon,
  MyrteFlower,
  ProfileNavIcon,
  Sheet,
  TargetNavIcon,
  UndoIcon,
} from '@myrte/ui';
import { triggerUserSos } from '../state/prototype-store';
import { TABS, initials, todayOf, useMyrte, type Tab } from './model';
import { TodayScreen } from './screens/Today';
import { CircleScreen } from './screens/Circle';
import { GoalsScreen } from './screens/Goals';
import { BilanScreen } from './screens/Bilan';
import { ProfileScreen } from './screens/Profile';
import { BugIdea } from './flows/BugIdea';
import { SignedOut } from './flows/SignedOut';
import { QuestionnaireBanner } from './flows/Questionnaires';
import { NotifNudge } from './flows/NotifNudge';

const NAV_ICON: Record<Tab, () => JSX.Element> = {
  today: () => <HomeTodayIcon />,
  circle: () => <CircleNavIcon />,
  goals: () => <TargetNavIcon />,
  bilan: () => <BarsNavIcon />,
  profile: () => <ProfileNavIcon />,
};

export function Shell(): JSX.Element {
  const { ui, store, persona, go, openSheet } = useMyrte();
  const [bugOpen, setBugOpen] = useState(false);
  const idx = TABS.findIndex((t) => t.id === ui.tab);
  const today = todayOf(store, persona);
  const tone =
    ui.tab !== 'today' || !today
      ? 'pending'
      : today.status === 'completed_adapted'
        ? 'adapted'
        : today.status === 'rest_decision' || today.status === 'cancelled'
          ? 'rest'
          : today.status === 'planned'
            ? 'pending'
            : 'done';
  const me = store.profileOverrides[persona];
  /* Chaque onglet s'ouvre en haut : on ne garde pas le défilement de l'onglet précédent. */
  useLayoutEffect(() => {
    document.getElementById('main')?.scrollTo(0, 0);
  }, [ui.tab]);

  if (store.authDemo.status !== 'signed_in') return <SignedOut />;

  return (
    <div
      className="mv-app"
      data-tone={tone}
      style={{ ['--flow' as string]: idx, ['--tilt' as string]: `${idx * 40}deg` }}
      data-feedback-screen={TABS[idx]?.label}
    >
      <div className="lagoon" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <header className="top" data-myrte-label="Barre du haut">
        <span className="brand" role="img" aria-label="Myrte">
          <MyrteFlower size={32} anim={tone === 'adapted' ? 'planb' : 'none'} />
        </span>
        <span className="grow" />
        <button
          type="button"
          className="pill glass"
          onClick={() => openSheet('sos')}
          data-myrte-label="Coup de mou"
        >
          <BatteryLowIcon />
          <span>Coup de mou</span>
        </button>
        <button
          type="button"
          className="pill flag"
          onClick={() => setBugOpen(true)}
          data-feedback-ignore="true"
        >
          <BugIcon className="ic" size={20} />
          <span>Bug ou idée ?</span>
        </button>
        <button type="button" className="me" onClick={() => go('profile')}>
          {initials(`${me.firstName} ${me.lastName}`)}
          <span className="sr-only"> : mon profil, {me.firstName}</span>
        </button>
      </header>
      <QuestionnaireBanner />
      <main className="view" id="main" style={{ viewTransitionName: 'mv-view' }} tabIndex={-1}>
        <CurrentTab tab={ui.tab} />
      </main>
      <nav
        className="navbar glass"
        aria-label="Sections"
        style={{ ['--tab' as string]: idx, viewTransitionName: 'mv-nav' }}
        data-myrte-label="Navigation"
      >
        <span className="drop" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-current={ui.tab === t.id ? 'page' : undefined}
            onClick={() => go(t.id)}
            data-myrte-label={`Onglet ${t.label}`}
          >
            {NAV_ICON[t.id]()}
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
      <div id="mv-sheet-host" className="sheet-host" />
      <Toasts />
      <SosSheet />
      <NotifNudge />
      <BugIdea open={bugOpen} onClose={() => setBugOpen(false)} />
    </div>
  );
}

function CurrentTab({ tab }: { tab: Tab }): JSX.Element {
  switch (tab) {
    case 'circle':
      return <CircleScreen />;
    case 'goals':
      return <GoalsScreen />;
    case 'bilan':
      return <BilanScreen />;
    case 'profile':
      return <ProfileScreen />;
    default:
      return <TodayScreen />;
  }
}

export function Toasts(): JSX.Element {
  const { toasts, dismissToast } = useMyrte();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div className="toast" key={t.id}>
          <span>{t.text}</span>
          {t.undo ? (
            <button
              type="button"
              onClick={() => {
                t.undo?.();
                dismissToast(t.id);
              }}
            >
              <UndoIcon className="ic" size={16} /> Annuler
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}

/* Coup de mou : toujours accessible depuis la barre du haut. Prévient les amis proches. */
const SOS_MESSAGES = [
  { id: 'm1', label: 'Pas la forme ce soir, un mot me ferait du bien' },
  { id: 'm2', label: 'Je n’ai pas envie de sortir, motivez-moi' },
  { id: 'm3', label: 'Quelqu’un pour bouger avec moi ?' },
] as const;

function SosSheet(): JSX.Element {
  const { sheet, openSheet, store, persona, apply } = useMyrte();
  const [pick, setPick] = useState<string | null>('m1');
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (sheet === 'sos') setSent(false);
  }, [sheet]);
  const me = store.profileOverrides[persona];
  const today = todayOf(store, persona);
  const closeCount = store.closeFriendIds.length;
  const text = SOS_MESSAGES.find((m) => m.id === pick)?.label ?? SOS_MESSAGES[0].label;
  return (
    <Sheet
      open={sheet === 'sos'}
      onClose={() => openSheet(null)}
      kicker="Coup de mou"
      title={sent ? 'Message envoyé' : 'Prévenir mes amis proches'}
      footer={
        sent ? (
          <button type="button" className="btn" onClick={() => openSheet(null)}>
            Fermer
          </button>
        ) : (
          <>
            <button type="button" className="btn soft" onClick={() => openSheet(null)}>
              Pas maintenant
            </button>
            <button
              type="button"
              className="btn now"
              onClick={() => {
                apply(
                  (s) =>
                    triggerUserSos(s, persona, me.firstName, today?.title ?? 'Ma séance', text),
                  { event: 'sos.sent' },
                );
                setSent(true);
              }}
            >
              <BatteryLowIcon className="ic" size={18} />
              Envoyer à {closeCount} ami{closeCount > 1 ? 's' : ''} proche
              {closeCount > 1 ? 's' : ''}
            </button>
          </>
        )
      }
    >
      {sent ? (
        <div className="note ok" role="status">
          Tes amis proches ont reçu ton message. Tu n’as rien à justifier : une séance courte ou un
          repos choisi comptent aussi.
        </div>
      ) : (
        <>
          <p className="lead">Seuls tes amis proches le reçoivent. Aucune séance n’est annulée.</p>
          <ChoiceChips
            options={SOS_MESSAGES}
            value={pick}
            onChange={(v) => setPick((v as string) ?? 'm1')}
            label="Message"
          />
          <div className="note">
            Idée : une version de 10 minutes suffit souvent à relancer. Tu peux aussi choisir un
            repos depuis « Pas ce soir ».
          </div>
        </>
      )}
    </Sheet>
  );
}
