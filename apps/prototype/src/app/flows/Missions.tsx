/* Missions de test : test d'utilisabilité par tâches, non modéré, à distance.
   Procédure : accueil (prénom, e-mail facultatif, consentement) → 8 missions détectées
   automatiquement → facilité perçue après chaque mission (SEQ, 1 à 7 ; Sauro et Dumas, 2009)
   → UMUX-Lite (Lewis et al., 2013) et questions ouvertes → envoi.
   Tout au long : journal horodaté des gestes (élément touché, jamais le texte tapé), des écrans,
   des indices, des abandons et des erreurs. Le module de calcul est `../tracking.ts`. */
import { useEffect, useRef, useState, type JSX } from 'react';
import { CheckIcon, ChevronDownIcon, FlagTaskIcon, ScalePicker } from '@myrte/ui';
import { TABS, useMyrte, type AppEvent } from '../model';
import {
  addEntry,
  closeMission,
  createSession,
  summarize,
  umuxLite,
  type FinalAnswers,
  type TestMode,
  type TestSession,
  type Tester,
  type TrackEntry,
} from '../tracking';
import { describe } from './BugIdea';

interface Mission {
  id: string;
  title: string;
  hint: string;
  done: (e: AppEvent, d?: string) => boolean;
}
export const MISSIONS: readonly Mission[] = [
  {
    id: 'account',
    title: 'Crée ton compte.',
    hint: 'Le bouton « Tester Myrte » est sur la page d’accueil.',
    done: (e) => e === 'onboarding.done',
  },
  {
    id: 'planb',
    title: 'Ce soir, le travail déborde : prends ton Plan B.',
    hint: 'Regarde sous la séance du jour.',
    done: (e) => e === 'session.planb',
  },
  {
    id: 'done',
    title: 'Tu as fait ton Plan B : note-le.',
    hint: 'Un seul geste suffit.',
    done: (e) => e === 'session.done',
  },
  {
    id: 'sos',
    title: 'Coup de mou : préviens tes amis proches.',
    hint: 'C’est accessible depuis tous les écrans.',
    done: (e) => e === 'sos.sent',
  },
  {
    id: 'sankey',
    title: 'Dans ton bilan, affiche les séances sauvées par le Plan B.',
    hint: 'Sur téléphone, ouvre « Flux », puis touche « Plan B » sur le schéma « Du prévu au réel ».',
    done: (e, d) => e === 'sankey.filter' && d === 'plan_b_rescheduled',
  },
  {
    id: 'encourage',
    title: 'Un proche a un coup de mou : envoie-lui un mot.',
    hint: 'Sur l’écran du jour ou dans le Cercle.',
    done: (e) => e === 'sos.reply',
  },
  {
    id: 'logout',
    title: 'Déconnecte-toi, puis reconnecte-toi.',
    hint: 'Tout se passe dans ton profil.',
    done: (e) => e === 'auth.signin',
  },
  {
    id: 'feedback',
    title: 'Signale un bug ou une idée, même petite.',
    hint: 'Le bouton orange en haut.',
    done: (e) => e === 'feedback.sent',
  },
];

type Phase = 'welcome' | 'free' | 'doing' | 'rate' | 'final' | 'sent';
interface MissionState {
  phase: Phase;
  index: number;
  session: TestSession | null;
  /** Faux tant que l'envoi final n'a pas été confirmé par le serveur. */
  delivered?: boolean;
}

/** Archive de toutes les sessions passées sur ce navigateur (lue par la vue « Tests »). */
export const TESTS_ARCHIVE_KEY = 'myrte.maquette.tests.sessions';
export const missionsKey = (edition: string): string =>
  `myrte.maquette.missions.v2${edition === 'public' ? '.public' : ''}`;

function loadState(edition: string): MissionState {
  try {
    const s = JSON.parse(
      localStorage.getItem(missionsKey(edition)) ?? 'null',
    ) as MissionState | null;
    if (s && typeof s.index === 'number' && s.phase) return s;
  } catch {
    /* rien */
  }
  return { phase: 'welcome', index: 0, session: null };
}

export function readArchive(): TestSession[] {
  try {
    const list = JSON.parse(localStorage.getItem(TESTS_ARCHIVE_KEY) ?? '[]') as unknown;
    return Array.isArray(list) ? (list as TestSession[]) : [];
  } catch {
    return [];
  }
}
function archive(session: TestSession): void {
  try {
    const list = readArchive().filter((s) => s.id !== session.id);
    localStorage.setItem(TESTS_ARCHIVE_KEY, JSON.stringify([session, ...list].slice(0, 200)));
  } catch {
    /* stockage plein : l'envoi distant reste la source */
  }
}

const isLocal = (): boolean => ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

/** Champs du formulaire Netlify `myrte-missions` : une synthèse lisible + la session complète. */
export function netlifyFields(s: TestSession): Record<string, string> {
  const sum = summarize(s);
  return {
    'form-name': 'myrte-missions',
    'bot-field': '',
    session_id: s.id,
    status: s.status,
    mode: s.mode ?? 'guidé',
    first_name: s.tester.firstName,
    email: s.tester.email,
    research_consent: s.tester.researchConsent ? 'oui' : 'non',
    recontact_consent: s.tester.recontactConsent ? 'oui' : 'non',
    device: `${s.device.type} ${s.device.width}×${s.device.height}${s.device.standalone ? ' installée' : ''}`,
    edition: s.edition,
    started_at: s.startedAt,
    total_seconds: String(sum.totalSeconds),
    success_count: `${sum.successCount}/${MISSIONS.length}`,
    seq_mean: sum.meanSeq === null ? '' : String(sum.meanSeq),
    umux_needs: String(s.final?.umuxNeeds ?? ''),
    umux_easy: String(s.final?.umuxEasy ?? ''),
    umux_score: sum.umux === null ? '' : String(sum.umux),
    liked: s.final?.liked ?? '',
    disliked: s.final?.disliked ?? '',
    comment: s.final?.comment ?? '',
    session_json: JSON.stringify(s),
  };
}

/** Envoi : serveur local (un fichier par session) en local, Netlify Forms en ligne. */
/** Envoie la session ; renvoie vrai seulement si le serveur a confirmé la réception. */
async function submit(s: TestSession, beacon = false): Promise<boolean> {
  archive(s);
  try {
    const local = isLocal();
    const url = local ? '/__local-missions' : '/__forms.html';
    const body = local
      ? JSON.stringify({ session: s })
      : new URLSearchParams(netlifyFields(s)).toString();
    const type = local ? 'application/json' : 'application/x-www-form-urlencoded';
    if (beacon && typeof navigator.sendBeacon === 'function') {
      return navigator.sendBeacon(url, new Blob([body], { type }));
    }
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': type }, body });
    if (!res.ok) return false;
    if (local && !(res.headers.get('content-type') ?? '').includes('application/json'))
      return false;
    return true;
  } catch {
    /* hors ligne : la session reste dans l'archive locale */
    return false;
  }
}

const INTERACTIVE =
  'button, a, input, select, textarea, label, summary, [role="button"], [role="tab"], [role="switch"], [role="radio"], [role="checkbox"], [role="option"], [tabindex="0"]';

const SCREEN_NAMES: Record<string, string> = {
  vitrine: 'Accueil du site',
  onboarding: 'Inscription',
  admin: 'Vue chercheur',
};

export function MissionsPanel(): JSX.Element | null {
  const { ui, onEvent, setUi, nm, toast } = useMyrte();
  const [st, setSt] = useState<MissionState>(() => loadState(ui.edition));
  const [open, setOpen] = useState(
    () => !(ui.screen === 'vitrine' && loadState(ui.edition).phase === 'welcome'),
  );
  const [ping, setPing] = useState(false);
  const stRef = useRef(st);
  stRef.current = st;
  const sentPartial = useRef(-1);
  /* Une seule avance par note, même si le testeur touche deux fois. */
  const advanceTimer = useRef<number | undefined>(undefined);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (st.phase !== 'doing' || open) return undefined;
    const t0 = window.setTimeout(() => setPing(true), 16);
    const t1 = window.setTimeout(() => setPing(false), 960);
    return () => {
      window.clearTimeout(t0);
      window.clearTimeout(t1);
    };
  }, [st.phase, st.index, open]);

  useEffect(() => {
    const onOpenMissions = (ev: Event): void => {
      if (stRef.current.phase === 'welcome') {
        ev.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('myrte:open-missions', onOpenMissions);
    return () => window.removeEventListener('myrte:open-missions', onOpenMissions);
  }, []);

  useEffect(() => {
    if (!open || (st.phase !== 'welcome' && st.phase !== 'final')) return undefined;
    const onKey = (ev: KeyboardEvent): void => {
      if (ev.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, st.phase]);

  const tracking =
    !!st.session && (st.phase === 'doing' || st.phase === 'rate' || st.phase === 'free');
  const log = (entry: Omit<TrackEntry, 't' | 'mission'>): void => {
    setSt((s) =>
      s.session
        ? {
            ...s,
            session: addEntry(s.session, {
              ...entry,
              mission: s.phase === 'doing' ? (MISSIONS[s.index]?.id ?? null) : null,
            }),
          }
        : s,
    );
  };
  const logRef = useRef(log);
  logRef.current = log;
  const screenRef = useRef('');

  useEffect(() => {
    try {
      localStorage.setItem(missionsKey(ui.edition), JSON.stringify(st));
    } catch {
      /* rien */
    }
  }, [st, ui.edition]);

  /* Écran courant. */
  const screenName =
    ui.screen === 'app'
      ? (TABS.find((t) => t.id === ui.tab)?.label ?? ui.tab)
      : (SCREEN_NAMES[ui.screen] ?? ui.screen);
  screenRef.current = screenName;
  useEffect(() => {
    if (tracking) logRef.current({ kind: 'screen', what: screenName });
  }, [screenName, tracking]);
  /* Chaque mission commence par l'écran où se trouve le testeur. */
  const startMission = (s: TestSession, mission: Mission): TestSession =>
    addEntry(addEntry(s, { kind: 'mission.start', mission: mission.id, what: mission.title }), {
      kind: 'screen',
      mission: mission.id,
      what: screenRef.current,
    });

  /* Événements de l'appli et détection de fin de mission. */
  useEffect(
    () =>
      onEvent((e, d) => {
        const cur = stRef.current;
        if (!cur.session || !['doing', 'rate', 'free'].includes(cur.phase)) return;
        if (e === 'tab.change') return;
        logRef.current({ kind: 'event', what: d ? `${e} (${d})` : e });
        const m = MISSIONS[cur.index];
        if (cur.phase !== 'doing' || !m || !m.done(e, d)) return;
        setSt((s) => {
          if (!s.session || s.phase !== 'doing') return s;
          const withLog = addEntry(s.session, {
            kind: 'mission.success',
            mission: m.id,
            what: m.title,
          });
          return {
            ...s,
            phase: 'rate',
            session: {
              ...withLog,
              missions: [...withLog.missions, closeMission(withLog, m, true)],
            },
          };
        });
        setOpen(true);
      }),
    [onEvent],
  );

  /* Gestes : chaque toucher est noté avec son écran, sa zone et l'élément ; un toucher sur
     une zone qui ne réagit pas (« zone inerte ») révèle une affordance trompeuse. */
  useEffect(() => {
    if (!tracking) return undefined;
    const onClick = (ev: MouseEvent): void => {
      const el = ev.target instanceof Element ? ev.target : null;
      if (!el || el.closest('.missions, .demobar')) return;
      const hit = el.closest(INTERACTIVE);
      const target = describe(hit ?? el, document.body);
      const selecting = document.documentElement.dataset.fbSelect === '1';
      logRef.current({
        kind: hit || selecting ? 'click' : 'dead-click',
        what: selecting ? `Bug ou idée, élément choisi : ${target.element}` : target.element,
        where: `${target.screen} › ${target.zone}`,
      });
    };
    const onError = (ev: ErrorEvent): void =>
      logRef.current({ kind: 'error', what: String(ev.message).slice(0, 160) });
    const onVis = (): void => {
      const hidden = document.visibilityState === 'hidden';
      logRef.current({
        kind: hidden ? 'hidden' : 'visible',
        what: hidden ? 'Quitte l’appli' : 'Revient',
      });
      /* Abandon possible : on envoie l'état en cours, une fois par mission franchie. */
      const s = stRef.current.session;
      if (hidden && s && sentPartial.current !== s.missions.length) {
        sentPartial.current = s.missions.length;
        void submit(s, true);
      }
    };
    document.addEventListener('click', onClick, true);
    window.addEventListener('error', onError);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('error', onError);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [tracking]);

  if (!ui.missions) return null;
  const m = MISSIONS[st.index];

  const begin = (tester: Tester, mode: TestMode): void => {
    const s = createSession({
      tester,
      mode,
      edition: ui.edition,
      device: {
        type: ui.viewport === 'phone' || innerWidth < 900 ? 'téléphone' : 'ordinateur',
        width: innerWidth,
        height: innerHeight,
        standalone: matchMedia('(display-mode: standalone)').matches,
      },
    });
    if (mode === 'libre') {
      setSt({
        phase: 'free',
        index: 0,
        session: addEntry(s, { kind: 'screen', mission: null, what: screenRef.current }),
      });
      setOpen(false);
      return;
    }
    const first = MISSIONS[0]!;
    setSt({
      phase: 'doing',
      index: 0,
      session: startMission(s, first),
    });
    setOpen(false);
  };
  /* Depuis l'exploration libre : on passe aux missions (sans refaire l'inscription si elle est faite). */
  const toGuided = (): void => {
    setSt((s) => {
      if (!s.session) return s;
      const signedUp = s.session.log.some((e) => e.what === 'onboarding.done');
      const index = signedUp ? 1 : 0;
      return {
        phase: 'doing',
        index,
        session: { ...startMission(s.session, MISSIONS[index]!), mode: 'libre puis guidé' },
      };
    });
    setOpen(false);
  };
  const endFree = (): void => {
    log({ kind: 'event', what: 'Fin de l’exploration libre' });
    setSt((s) => ({ ...s, phase: 'final' }));
    setOpen(true);
  };
  const free = st.session?.mode === 'libre';
  const nextMission = (): void => {
    const prevIdx = stRef.current.index;
    const last = prevIdx + 1 >= MISSIONS.length;
    setSt((s) => {
      if (!s.session) return s;
      if (s.index + 1 >= MISSIONS.length) return { ...s, phase: 'final' };
      const next = MISSIONS[s.index + 1]!;
      return {
        ...s,
        index: s.index + 1,
        phase: 'doing',
        session: startMission(s.session, next),
      };
    });
    if (prevIdx === 0) {
      toast(`Mission 2 : tu es maintenant dans le compte de ${nm('Axel')} (3 semaines d’usage).`);
    }
    setOpen(last);
  };
  const giveUp = (): void => {
    if (!m) return;
    setSt((s) => {
      if (!s.session) return s;
      const withLog = addEntry(s.session, { kind: 'mission.giveup', mission: m.id, what: m.title });
      return {
        ...s,
        phase: 'rate',
        session: {
          ...withLog,
          missions: [...withLog.missions, closeMission(withLog, m, false)],
        },
      };
    });
  };
  const rate = (v: number): void => {
    setSt((s) => {
      if (!s.session) return s;
      const last = s.session.missions.length - 1;
      const ms = s.session.missions.map((r, i) => (i === last ? { ...r, seq: v } : r));
      const withLog = addEntry(s.session, {
        kind: 'mission.rated',
        mission: ms.at(-1)?.id ?? null,
        what: `Facilité ${v}/7`,
      });
      return { ...s, session: { ...withLog, missions: ms } };
    });
    window.clearTimeout(advanceTimer.current);
    advanceTimer.current = window.setTimeout(nextMission, 420);
  };
  const finish = (final: FinalAnswers, extra: Partial<Tester>): void => {
    const s0 = stRef.current.session;
    if (!s0) return;
    const done: TestSession = {
      ...addEntry(s0, { kind: 'finish', mission: null, what: 'Réponses envoyées' }),
      tester: { ...s0.tester, ...extra },
      final,
      status: 'terminée',
      finishedAt: new Date().toISOString(),
    };
    setSt((s) => ({ ...s, phase: 'sent', session: done, delivered: false }));
    void deliver(done);
  };
  const deliver = async (s: TestSession): Promise<void> => {
    setSending(true);
    const ok = await submit(s);
    setSending(false);
    setSt((cur) => (cur.session?.id === s.id ? { ...cur, delivered: ok } : cur));
  };
  const restart = (): void => {
    setSt({ phase: 'welcome', index: 0, session: null });
    setOpen(true);
  };

  const modal = open && (st.phase === 'welcome' || st.phase === 'final');

  return (
    <>
      {modal ? (
        <div className="missions-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />
      ) : null}
      <aside
        className={`missions glass${open ? ' open' : ''}${modal ? ' modal' : ''}${ping ? ' ping' : ''}`}
        data-feedback-ignore="true"
        aria-label="Missions de test"
        aria-live="polite"
      >
        <button
          type="button"
          className="m-head"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
        >
          <FlagTaskIcon className="ic" size={18} />
          <span className="m-title">
            <small>
              {st.phase === 'welcome'
                ? 'Tester Myrte'
                : st.phase === 'free'
                  ? 'Exploration libre · enregistrement en cours'
                  : st.phase === 'final' || st.phase === 'sent'
                    ? free
                      ? 'Exploration terminée'
                      : 'Missions terminées'
                    : `Mission ${st.index + 1} sur ${MISSIONS.length}`}
            </small>
            {st.phase === 'welcome' && !open ? (
              <b>8 missions (10 min) ou exploration libre</b>
            ) : null}
            {st.phase === 'doing' && m && !open ? <b>{m.title}</b> : null}
            {st.phase === 'free' && !open ? <b>Touche ici quand tu as fini</b> : null}
          </span>
          {!open && (st.phase === 'doing' || st.phase === 'welcome') ? (
            <span className="m-cue">{st.phase === 'doing' ? 'Aide' : 'Ouvrir'}</span>
          ) : null}
          <span className="m-bar" aria-hidden="true">
            <i
              style={{ width: `${((st.session?.missions.length ?? 0) / MISSIONS.length) * 100}%` }}
            />
          </span>
          <ChevronDownIcon className="ic chev" size={18} />
        </button>
        {open ? (
          <div className="m-body fade" key={`${st.index}-${st.phase}`}>
            {st.phase === 'welcome' ? (
              <Welcome onStart={begin} />
            ) : st.phase === 'free' ? (
              <>
                <p className="h3">Explore Myrte comme tu veux</p>
                <p className="small">
                  Crée un compte, touche à tout, reviens en arrière : il n’y a pas de bonne façon de
                  faire. Ce que tu fais est enregistré pour le mémoire.
                </p>
                <p className="small">
                  Quand tu as fait le tour, réponds à quelques questions (2 minutes).
                </p>
                <button type="button" className="btn now wide" onClick={endFree}>
                  J’ai fini, répondre aux questions
                </button>
                <button type="button" className="btn soft wide" onClick={toGuided}>
                  Passer au test guidé (missions)
                </button>
              </>
            ) : st.phase === 'doing' && m ? (
              <>
                <p className="h3">{m.title}</p>
                {st.index === 0 ? (
                  <p className="small muted">
                    C’est l’appli qui est testée, pas toi. Bloqué ? « Je n’y arrive pas » est une
                    réponse utile.
                  </p>
                ) : null}
                {st.index === 1 ? (
                  <p className="small muted">
                    Tu es maintenant {nm('Axel')}, qui utilise Myrte depuis 3 semaines.
                  </p>
                ) : null}
                <details
                  className="more"
                  onToggle={(e) => {
                    if (e.currentTarget.open) log({ kind: 'hint', what: m.hint });
                  }}
                >
                  <summary>
                    <ChevronDownIcon className="ic" size={16} /> Un indice
                  </summary>
                  <div>
                    <p className="small">{m.hint}</p>
                  </div>
                </details>
                <button type="button" className="link" onClick={giveUp}>
                  Je n’y arrive pas, passer
                </button>
              </>
            ) : st.phase === 'rate' ? (
              <>
                <p className="h3">
                  {st.session?.missions.at(-1)?.success ? (
                    <>
                      <CheckIcon className="ic inline" size={18} /> Réussi !
                    </>
                  ) : (
                    'Noté, merci.'
                  )}{' '}
                  C’était facile ?
                </p>
                <ScalePicker
                  min={1}
                  max={7}
                  value={null}
                  onChange={rate}
                  label="Facilité de la mission, de 1 à 7"
                  lowLabel="Très difficile"
                  highLabel="Très facile"
                />
              </>
            ) : st.phase === 'final' && st.session ? (
              <FinalForm tester={st.session.tester} onSend={finish} />
            ) : (
              <>
                {st.delivered === false ? (
                  <div className="m-info" role="status">
                    {sending ? (
                      <p className="small">Envoi en cours…</p>
                    ) : (
                      <>
                        <p className="small">
                          <b>L’envoi n’a pas abouti.</b> Tes réponses sont gardées sur cet appareil
                          : vérifie ta connexion puis réessaie.
                        </p>
                        <button
                          type="button"
                          className="btn primary wide"
                          onClick={() => st.session && void deliver(st.session)}
                        >
                          Réessayer l’envoi
                        </button>
                      </>
                    )}
                  </div>
                ) : null}
                <p className="h3">
                  Merci {st.session?.tester.firstName}
                  {st.delivered === false ? '.' : ', c’est envoyé.'}
                </p>
                <p className="small">
                  Ton identifiant de test : <b className="num">{st.session?.id}</b>. Garde-le si tu
                  veux un jour faire effacer tes réponses.
                </p>
                <p className="small">
                  Tu peux continuer à explorer librement et signaler ce que tu veux avec « Bug ou
                  idée ? ».
                </p>
                <button
                  type="button"
                  className="btn soft wide"
                  onClick={() => setUi({ missions: false })}
                >
                  Fermer ce panneau
                </button>
                {ui.edition === 'complete' ? (
                  <button type="button" className="link" onClick={restart}>
                    Lancer un nouveau test
                  </button>
                ) : null}
              </>
            )}
          </div>
        ) : null}
      </aside>
    </>
  );
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Welcome({ onStart }: { onStart: (t: Tester, mode: TestMode) => void }): JSX.Element {
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [research, setResearch] = useState(false);
  const [recontact, setRecontact] = useState(false);
  const [tried, setTried] = useState(false);
  const errs = {
    firstName: firstName.trim().length < 2 ? 'Indique ton prénom.' : '',
    email: email.trim() && !EMAIL.test(email.trim()) ? 'Cette adresse semble incomplète.' : '',
    research: research ? '' : 'Coche cette case pour commencer.',
  };
  const ok = !errs.firstName && !errs.email && !errs.research;
  const start = (mode: TestMode): void => {
    setTried(true);
    if (!ok) return;
    onStart(
      {
        firstName: firstName.trim().slice(0, 40),
        email: email.trim().slice(0, 120),
        researchConsent: true,
        recontactConsent: !!email.trim() && recontact,
      },
      mode,
    );
  };
  return (
    <div className="stack">
      <p className="h3">Merci de tester Myrte !</p>
      <p className="small">
        Myrte aide à garder le rythme en sport, sans culpabiliser. Ton avis sert à l’améliorer avant
        la vraie version.
      </p>
      <div className="m-info">
        <p className="small">
          <b>Ce qu’on enregistre pendant le test :</b> les écrans que tu visites, les boutons que tu
          touches, le temps passé et tes réponses. Jamais ce que tu tapes dans les champs de
          l’appli.
        </p>
        <p className="small muted">
          Pour le mémoire MBA2 EPITECH d’Axel Momper. Gardé jusqu’à la fin de l’étude, puis
          supprimé. Tu peux demander l’effacement à tout moment.
        </p>
      </div>
      <label className="field">
        <span>Ton prénom</span>
        <input
          className="input"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          autoComplete="given-name"
          aria-invalid={tried && !!errs.firstName}
        />
      </label>
      {tried && errs.firstName ? <p className="err">{errs.firstName}</p> : null}
      <label className="field">
        <span>Ton e-mail (facultatif)</span>
        <input
          className="input"
          type="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          aria-invalid={tried && !!errs.email}
        />
      </label>
      {tried && errs.email ? <p className="err">{errs.email}</p> : null}
      {email.trim() ? (
        <label className="check">
          <input
            type="checkbox"
            checked={recontact}
            onChange={(e) => setRecontact(e.target.checked)}
          />
          <span>On peut me recontacter pour la bêta ou un court échange sur mon test.</span>
        </label>
      ) : null}
      <label className="check">
        <input type="checkbox" checked={research} onChange={(e) => setResearch(e.target.checked)} />
        <span>J’ai compris et j’accepte que mon test soit enregistré.</span>
      </label>
      {tried && errs.research ? <p className="err">{errs.research}</p> : null}
      <p className="m-ask">Comment veux-tu tester ?</p>
      <button type="button" className="m-choice primary" onClick={() => start('guidé')}>
        <b>Test guidé</b>
        <span>
          8 petites missions, environ 10 minutes. On te dit quoi faire, une étape à la fois.
        </span>
      </button>
      <button type="button" className="m-choice" onClick={() => start('libre')}>
        <b>Exploration libre</b>
        <span>Tu découvres l’appli à ta façon, puis tu donnes ton avis.</span>
      </button>
    </div>
  );
}

function FinalForm({
  tester,
  onSend,
}: {
  tester: Tester;
  onSend: (f: FinalAnswers, extra: Partial<Tester>) => void;
}): JSX.Element {
  const [u1, setU1] = useState<number | null>(null);
  const [u2, setU2] = useState<number | null>(null);
  const [liked, setLiked] = useState('');
  const [disliked, setDisliked] = useState('');
  const [comment, setComment] = useState('');
  const [email, setEmail] = useState('');
  const [recontact, setRecontact] = useState(false);
  const needEmail = !tester.email;
  const emailOk = !email.trim() || EMAIL.test(email.trim());
  const ok = u1 !== null && u2 !== null && emailOk;
  const area = (label: string, value: string, set: (v: string) => void): JSX.Element => (
    <label className="field">
      <span className="small">{label}</span>
      <textarea
        className="input"
        value={value}
        onChange={(e) => set(e.target.value)}
        maxLength={600}
      />
    </label>
  );
  return (
    <>
      <p className="h3">Dernières questions</p>
      <p className="small">Myrte répond à ce dont j’ai besoin.</p>
      <ScalePicker
        min={1}
        max={7}
        value={u1}
        onChange={setU1}
        label="Myrte répond à mes besoins"
        lowLabel="Pas du tout d’accord"
        highLabel="Tout à fait d’accord"
      />
      <p className="small">Myrte est facile à utiliser.</p>
      <ScalePicker
        min={1}
        max={7}
        value={u2}
        onChange={setU2}
        label="Myrte est facile à utiliser"
        lowLabel="Pas du tout d’accord"
        highLabel="Tout à fait d’accord"
      />
      {area('Ce qui t’a plu (facultatif)', liked, setLiked)}
      {area('Ce qui t’a gêné ou manqué (facultatif)', disliked, setDisliked)}
      {area('Autre chose ? (facultatif)', comment, setComment)}
      {needEmail ? (
        <>
          <label className="field">
            <span className="small">Ton e-mail pour la bêta (facultatif)</span>
            <input
              className="input"
              type="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>
          {email.trim() ? (
            <label className="check small">
              <input
                type="checkbox"
                checked={recontact}
                onChange={(e) => setRecontact(e.target.checked)}
              />
              <span>On peut me recontacter pour la bêta ou un court échange.</span>
            </label>
          ) : null}
        </>
      ) : null}
      {u1 !== null && u2 !== null ? (
        <p className="small muted">Ta note globale : {umuxLite(u1, u2)} sur 100.</p>
      ) : null}
      <button
        type="button"
        className="btn now wide"
        disabled={!ok}
        onClick={() =>
          onSend(
            {
              umuxNeeds: u1 ?? 1,
              umuxEasy: u2 ?? 1,
              liked: liked.trim(),
              disliked: disliked.trim(),
              comment: comment.trim(),
            },
            needEmail && email.trim()
              ? { email: email.trim().slice(0, 120), recontactConsent: recontact }
              : {},
          )
        }
      >
        Envoyer mes réponses
      </button>
    </>
  );
}
