/* Racine de la maquette fonctionnelle Myrte.
   PC : barre de démo (vue ordinateur / téléphone 390×844, profil, thème, édition, missions).
   Vrai téléphone : plein écran, et uniquement installé (PWA), sauf sortie de secours. */
import { useEffect, useState, type JSX } from 'react';
import {
  FlagTaskIcon,
  MoonIcon,
  MonitorIcon,
  RefreshCwIcon,
  Segmented,
  SmartphoneIcon,
  SunIcon,
} from '@myrte/ui';
import {
  MyrteProvider,
  PERSONA_CHOICES,
  useMyrte,
  withViewTransition,
  type PersonaChoice,
} from './model';
import { DemoApp } from './DemoApp';
import { DEMO_QUESTIONNAIRES, demoWindow, type DemoQuestionnaire } from './demo-frame';
import { Vitrine } from './flows/Vitrine';
import { AdminDashboard } from './flows/Admin';
import { MissionsPanel } from './flows/Missions';
import { InstallGate } from './flows/InstallGate';
import { Intro } from './flows/Intro';
import { isRealPhone, isStandalone } from './notifications';

export function MaquetteApp(): JSX.Element {
  return (
    <MyrteProvider>
      <Root />
    </MyrteProvider>
  );
}

function usePhone(): boolean {
  const [phone, setPhone] = useState(isRealPhone);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 899px) and (pointer: coarse)');
    const on = (): void => setPhone(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return phone;
}

function Root(): JSX.Element {
  const { ui, emit } = useMyrte();
  const phone = usePhone();
  /* Pour compter les abandons à l'installation : écran vu, puis première ouverture en appli. */
  useEffect(() => {
    if (!phone || !isStandalone()) return;
    try {
      if (window.localStorage.getItem('myrte.maquette.install.done') !== null) return;
      window.localStorage.setItem('myrte.maquette.install.done', '1');
    } catch {
      return;
    }
    emit('install.completed');
  }, [phone, emit]);
  /* L'onglet « Retour » (public/quick-feedback.js) signale chaque envoi : mission « signaler ». */
  useEffect(() => {
    const onSent = (): void => emit('feedback.sent');
    window.addEventListener('myrte:quick-feedback-sent', onSent);
    return () => window.removeEventListener('myrte:quick-feedback-sent', onSent);
  }, [emit]);
  useEffect(() => {
    document.documentElement.dataset.theme = ui.theme;
    document.documentElement.style.colorScheme = ui.theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', ui.theme === 'dark' ? '#100e1a' : '#f5f3fa');
  }, [ui.theme]);

  const gated =
    phone &&
    !isStandalone() &&
    !ui.installBypass &&
    ui.screen !== 'vitrine' &&
    ui.screen !== 'admin';
  const inApp = ui.screen !== 'vitrine' && ui.screen !== 'admin';
  const screen = (
    <>
      {inApp && !gated ? <Intro /> : null}
      {gated ? <InstallGate /> : <ScreenSwitch />}
    </>
  );

  const inPhone = ui.viewport === 'phone';
  if (phone) {
    return (
      <div
        className={`mv mv-root is-phone${ui.missions ? ' has-missions' : ''}`}
        data-theme={ui.theme}
      >
        {screen}
        {ui.edition === 'public' ? null : <MissionsPanel />}
        <Toasts />
      </div>
    );
  }
  return (
    <div className={`mv mv-root is-desk view-${ui.viewport}`} data-theme={ui.theme}>
      <DemoBar />
      {/* Même structure dans les deux vues : l'application garde son écran quand on en change. */}
      <div className={inPhone ? 'stage' : 'desk'}>
        <div
          className={inPhone ? 'phone' : 'wide'}
          aria-label={inPhone ? 'Aperçu téléphone 390 × 844' : undefined}
          role={inPhone ? 'group' : undefined}
        >
          {inPhone ? <span className="notch" aria-hidden="true" /> : null}
          {screen}
        </div>
      </div>
      {ui.edition === 'public' ? null : <MissionsPanel />}
      <Toasts />
    </div>
  );
}

function ScreenSwitch(): JSX.Element {
  const { ui, demoRun } = useMyrte();
  if (ui.screen === 'vitrine') return <Vitrine />;
  if (ui.screen === 'admin' && ui.edition === 'complete') return <AdminDashboard />;
  if (demoRun === null) return <div className="demo-app" aria-busy="true" />;
  const persona = ui.persona === 'admin' ? 'axel' : ui.persona;
  return <DemoApp key={`${persona}-${demoRun}`} persona={persona} />;
}

function Toasts(): JSX.Element {
  const { toasts } = useMyrte();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div className="toast" key={t.id}>
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}

function DemoBar(): JSX.Element {
  const { ui, setUi, resetDemo } = useMyrte();
  const pub = ui.edition === 'public';
  const pickPersona = (p: PersonaChoice): void =>
    withViewTransition(() => setUi({ persona: p, screen: p === 'admin' ? 'admin' : 'app' }));
  return (
    <header className="demobar" data-feedback-ignore="true" aria-label="Barre de démonstration">
      <span className="db-title">
        Maquette Myrte{' '}
        <small>
          {pub ? 'version test · données fictives' : 'version complète · données fictives'}
        </small>
      </span>
      <Segmented
        value={ui.viewport}
        onChange={(v) => withViewTransition(() => setUi({ viewport: v }))}
        label="Affichage"
        options={[
          { id: 'desktop', label: 'Ordinateur', icon: <MonitorIcon className="ic" size={16} /> },
          { id: 'phone', label: 'Téléphone', icon: <SmartphoneIcon className="ic" size={16} /> },
        ]}
      />
      {pub ? null : (
        <label className="db-select">
          <span>Profil</span>
          <select
            value={ui.screen === 'vitrine' ? '' : ui.persona}
            onChange={(e) =>
              e.target.value
                ? pickPersona(e.target.value as PersonaChoice)
                : setUi({ screen: 'vitrine' })
            }
          >
            <option value="">Site vitrine</option>
            {PERSONA_CHOICES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} · {p.hint}
              </option>
            ))}
          </select>
        </label>
      )}
      {!pub && ui.screen === 'app' && ui.persona !== 'new_user' ? (
        <label className="db-select">
          <span>Questionnaire</span>
          <select
            value=""
            onChange={(e) =>
              demoWindow()?.myrteDemo?.questionnaire(e.target.value as DemoQuestionnaire)
            }
          >
            <option value="">Ouvrir…</option>
            {DEMO_QUESTIONNAIRES.map((q) => (
              <option key={q.id} value={q.id}>
                {q.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <span className="grow" />
      <button
        type="button"
        className="iconbtn"
        onClick={() => setUi({ theme: ui.theme === 'dark' ? 'light' : 'dark' })}
        aria-label={ui.theme === 'dark' ? 'Passer en thème clair' : 'Passer en thème sombre'}
      >
        {ui.theme === 'dark' ? (
          <SunIcon className="ic" size={18} />
        ) : (
          <MoonIcon className="ic" size={18} />
        )}
      </button>
      {pub ? (
        <button
          type="button"
          className="btn soft"
          onClick={() => {
            withViewTransition(() => setUi({ screen: 'vitrine' }));
            /* La vitrine se monte après la transition : on attend que #etude existe. */
            let tries = 0;
            const scrollToStudy = (): void => {
              const target = document.getElementById('etude');
              if (target) target.scrollIntoView({ behavior: 'smooth' });
              else if (tries++ < 60) requestAnimationFrame(scrollToStudy);
            };
            requestAnimationFrame(scrollToStudy);
          }}
        >
          Participer à l’étude
        </button>
      ) : (
        <button
          type="button"
          className={`btn ${ui.missions ? 'soft' : 'line'}`}
          aria-pressed={ui.missions}
          onClick={() => setUi({ missions: !ui.missions })}
        >
          <FlagTaskIcon className="ic" size={16} /> Missions
        </button>
      )}
      {pub ? null : (
        <button
          type="button"
          className="btn line edition"
          onClick={() => {
            window.location.search = '?v=public&demo=1';
          }}
          title="Ce que verront les testeurs"
        >
          Version test
        </button>
      )}
      {pub && new URLSearchParams(location.search).has('demo') ? (
        <button
          type="button"
          className="btn line edition"
          onClick={() => {
            window.location.search = '?v=complete';
          }}
        >
          Version complète
        </button>
      ) : null}
      <button
        type="button"
        className="iconbtn"
        onClick={() => resetDemo()}
        aria-label="Remettre la démo à zéro"
        title="Remettre la démo à zéro"
      >
        <RefreshCwIcon className="ic" size={18} />
      </button>
    </header>
  );
}
