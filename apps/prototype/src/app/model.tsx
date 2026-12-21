/* Cœur de la maquette : réglages d'affichage, écran montré, messages et événements suivis par les
   missions. Les écrans et leurs données fictives viennent de la vraie application (demo-frame.ts). */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type JSX,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { clearDemoData } from './demo-frame';
import { fictionText } from './fiction';
import type { ActivePersonaId } from '../data/cercle-axel-seed';
import { isDemoPath, UNIFIED_SITE } from './site';

export type Screen = 'vitrine' | 'app' | 'admin';
export type Edition = 'complete' | 'public';
export type Viewport = 'desktop' | 'phone';
export type PersonaChoice = ActivePersonaId | 'admin';

export const PERSONA_CHOICES: readonly { id: PersonaChoice; label: string; hint: string }[] = [
  { id: 'axel', label: 'Axel', hint: '4 séances par semaine' },
  { id: 'prisca', label: 'Prisca', hint: 'Amie proche, 2 à 3 séances' },
  { id: 'stephane', label: 'Stéphane', hint: 'Horaires chargés, Plan B' },
  { id: 'new_user', label: 'Nouvel inscrit', hint: 'Inscription J0 et T0' },
  { id: 'admin', label: 'Vue chercheur', hint: 'Tableau de bord de l’étude' },
];

export interface UiState {
  screen: Screen;
  theme: 'light' | 'dark';
  viewport: Viewport;
  persona: PersonaChoice;
  edition: Edition;
  missions: boolean;
  installBypass: boolean;
}

export type AppEvent =
  | 'onboarding.done'
  | 'session.done'
  | 'session.adapted'
  | 'session.planb'
  | 'session.cancelled'
  | 'sos.sent'
  | 'sos.reply'
  | 'circle.encouraged'
  | 'sankey.filter'
  | 'questionnaire.sent'
  | 'auth.signout'
  | 'auth.signin'
  | 'feedback.sent'
  | 'install.gate_shown'
  | 'install.completed';

interface Toast {
  id: number;
  text: string;
}

const UI_KEY = 'myrte.maquette.ui.v1';

function uiKey(edition: Edition): string {
  return edition === 'public' ? `${UI_KEY}.public` : UI_KEY;
}

function readSavedUi(edition: Edition): Partial<UiState> {
  try {
    return JSON.parse(window.localStorage.getItem(uiKey(edition)) ?? '{}') as Partial<UiState>;
  } catch {
    return {};
  }
}

/* L'édition vient de l'adresse (?v=public pour les testeurs) ; chaque édition garde ses réglages à part. */
/* L'appli installée s'ouvre sur « / » : elle reprend l'édition dans laquelle elle a été installée. */
const INSTALLED_EDITION_KEY = 'myrte.maquette.edition';

/** ?v= gagne ; sinon « /demo » = complète ; sinon la racine suit le réglage du site. */
export function resolveEdition(
  params: URLSearchParams,
  pathname: string,
  standalone: boolean,
  remembered: string | null,
): Edition {
  const v = params.get('v');
  if (v === 'public' || v === 'complete') return v;
  if (isDemoPath(pathname)) return 'complete';
  if (UNIFIED_SITE) return 'public';
  return standalone && remembered === 'public' ? 'public' : 'complete';
}

function readInitialUi(): UiState {
  const params = new URLSearchParams(window.location.search);
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  let remembered: string | null = null;
  try {
    if (params.get('v') === 'public') localStorage.setItem(INSTALLED_EDITION_KEY, 'public');
    else if (params.get('v') === 'complete') localStorage.removeItem(INSTALLED_EDITION_KEY);
    remembered = localStorage.getItem(INSTALLED_EDITION_KEY);
  } catch {
    /* stockage indisponible : on reste sur l'adresse */
  }
  const edition = resolveEdition(params, window.location.pathname, standalone, remembered);
  const saved = readSavedUi(edition);
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const persona: PersonaChoice =
    edition === 'public' && saved.persona !== 'new_user' ? 'axel' : (saved.persona ?? 'axel');
  /* L'inscription était un écran à part : elle se fait maintenant dans l'application. */
  const savedScreen = saved.screen as Screen | 'onboarding' | undefined;
  const screen: Screen =
    params.get('admin') !== null && edition === 'complete'
      ? 'admin'
      : savedScreen === 'onboarding'
        ? 'app'
        : (savedScreen ?? 'vitrine');
  return {
    screen: edition === 'public' && screen === 'admin' ? 'app' : screen,
    theme: saved.theme ?? (prefersDark ? 'dark' : 'light'),
    viewport: saved.viewport ?? 'desktop',
    persona,
    edition,
    missions: edition === 'public' ? false : (saved.missions ?? false),
    installBypass: saved.installBypass ?? false,
  };
}

interface MyrteCtx {
  ui: UiState;
  setUi: (patch: Partial<UiState>) => void;
  /** Adresse affichée dans l'application, sans le préfixe de la démo. */
  path: string;
  setPath: (path: string) => void;
  emit: (e: AppEvent, detail?: string) => void;
  onEvent: (fn: (e: AppEvent, detail?: string) => void) => () => void;
  toast: (text: string) => void;
  toasts: Toast[];
  /** Efface les données de la démo et rouvre l'application à neuf. */
  resetDemo: (silent?: boolean) => void;
  /** Numéro de l'ouverture en cours ; `null` pendant une remise à zéro. */
  demoRun: number | null;
  /** Prénom affiché : réel en version complète, fictif en version test. */
  nm: (text: string) => string;
}

const Ctx = createContext<MyrteCtx | null>(null);

export function useMyrte(): MyrteCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useMyrte hors du MyrteProvider');
  return v;
}

/** Change de vue avec une transition (View Transitions API si disponible). */
export function withViewTransition(update: () => void, dir = 1): void {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!doc.startViewTransition || reduce) {
    update();
    return;
  }
  document.documentElement.style.setProperty('--vt-dir', String(dir));
  doc.startViewTransition(() => {
    flushSync(update);
  });
}

export function MyrteProvider({ children }: { children: ReactNode }): JSX.Element {
  const [ui, setUiState] = useState<UiState>(readInitialUi);
  const [path, setPath] = useState('');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [demoRun, setDemoRun] = useState<number | null>(0);
  const listeners = useRef(new Set<(e: AppEvent, d?: string) => void>());
  const toastId = useRef(0);
  const runs = useRef(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(uiKey(ui.edition), JSON.stringify(ui));
    } catch {
      /* stockage indisponible : la démo continue sans mémoire */
    }
  }, [ui]);

  const emit = useCallback((e: AppEvent, d?: string) => {
    listeners.current.forEach((fn) => fn(e, d));
  }, []);
  const onEvent = useCallback((fn: (e: AppEvent, d?: string) => void) => {
    listeners.current.add(fn);
    return () => {
      listeners.current.delete(fn);
    };
  }, []);

  const toast = useCallback((text: string) => {
    toastId.current += 1;
    const id = toastId.current;
    setToasts((t) => [...t.slice(-1), { id, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  const setUi = useCallback(
    (patch: Partial<UiState>) => setUiState((u) => ({ ...u, ...patch })),
    [],
  );

  const resetDemo = useCallback(
    (silent = false) => {
      /* Le cadre est retiré d'abord : il ne peut plus réécrire ce qu'on efface. */
      flushSync(() => setDemoRun(null));
      void clearDemoData().then(() => {
        runs.current += 1;
        setDemoRun(runs.current);
        if (!silent) toast('Démo remise à zéro');
      });
    },
    [toast],
  );

  const nm = useCallback(
    (text: string) => (ui.edition === 'public' ? fictionText(text) : text),
    [ui.edition],
  );
  const value = useMemo<MyrteCtx>(
    () => ({ ui, setUi, path, setPath, emit, onEvent, toast, toasts, resetDemo, demoRun, nm }),
    [ui, setUi, path, emit, onEvent, toast, toasts, resetDemo, demoRun, nm],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
