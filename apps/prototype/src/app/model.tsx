/* Cœur de la maquette : état métier (store existant, inchangé) + état d'interface + annulation + événements.
   Aucune donnée réelle : tout vient du jeu fictif « Le Cercle d'Axel ». */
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
import { fictionText, fictionalize } from './fiction';
import type { ActivePersonaId, SessionRecord } from '../data/cercle-axel-seed';
import {
  createInitialPrototypeStore,
  loadPrototypeStore,
  savePrototypeStore,
  type PrototypeStoreState,
} from '../state/prototype-store';
import type { MarkState } from '@myrte/ui';
import { isDemoPath, UNIFIED_SITE } from './site';

export type Tab = 'today' | 'circle' | 'goals' | 'bilan' | 'profile';
export type Screen = 'vitrine' | 'onboarding' | 'app' | 'admin';
export type Edition = 'complete' | 'public';
export type Viewport = 'desktop' | 'phone';
export type PersonaChoice = ActivePersonaId | 'admin';

export const TABS: readonly { id: Tab; label: string }[] = [
  { id: 'today', label: 'Aujourd’hui' },
  { id: 'circle', label: 'Cercle' },
  { id: 'goals', label: 'Objectifs' },
  { id: 'bilan', label: 'Bilan' },
  { id: 'profile', label: 'Profil' },
];

export const PERSONA_CHOICES: readonly { id: PersonaChoice; label: string; hint: string }[] = [
  { id: 'axel', label: 'Axel', hint: '4 séances par semaine' },
  { id: 'prisca', label: 'Prisca', hint: 'Amie proche, 2 à 3 séances' },
  { id: 'stephane', label: 'Stéphane', hint: 'Horaires chargés, Plan B' },
  { id: 'new_user', label: 'Nouvel inscrit', hint: 'Inscription J0 et T0' },
  { id: 'admin', label: 'Vue chercheur', hint: 'Tableau de bord de l’étude' },
];

/** Date fictive de la démonstration : semaine 4 du pilote. */
export const DEMO_DAY = {
  label: 'Mercredi 9 décembre',
  dayIndex: 2,
  studyDay: 24,
  weekRange: '7 → 13 déc.',
};
export const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'] as const;

export interface UiState {
  screen: Screen;
  tab: Tab;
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
  | 'session.plus'
  | 'session.adapted'
  | 'session.planb'
  | 'session.rescheduled'
  | 'session.rest'
  | 'session.cancelled'
  | 'session.added'
  | 'session.undo'
  | 'sos.sent'
  | 'sos.reply'
  | 'sankey.filter'
  | 'comprendre.open'
  | 'goal.added'
  | 'goal.progress'
  | 'slot.saved'
  | 'week.mode'
  | 'body.revealed'
  | 'post.reacted'
  | 'post.created'
  | 'post.commented'
  | 'outing.joined'
  | 'challenge.action'
  | 'friend.accepted'
  | 'friend.close'
  | 'auth.signout'
  | 'auth.signin'
  | 'theme.changed'
  | 'share.opened'
  | 'share.exported'
  | 'feedback.sent'
  | 'notif.asked'
  | 'install.gate_shown'
  | 'install.completed'
  | 'questionnaire.sent'
  | 'tab.change';

interface Toast {
  id: number;
  text: string;
  undo?: () => void;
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
  const screen: Screen =
    params.get('admin') !== null && edition === 'complete' ? 'admin' : (saved.screen ?? 'vitrine');
  return {
    screen: edition === 'public' && screen === 'admin' ? 'app' : screen,
    tab: saved.tab ?? 'today',
    theme: saved.theme ?? (prefersDark ? 'dark' : 'light'),
    viewport: saved.viewport ?? 'desktop',
    persona,
    edition,
    missions: edition === 'public' ? false : (saved.missions ?? false),
    installBypass: saved.installBypass ?? false,
  };
}

interface MyrteCtx {
  store: PrototypeStoreState;
  ui: UiState;
  persona: ActivePersonaId;
  apply: (
    fn: (s: PrototypeStoreState) => PrototypeStoreState,
    opts?: { toast?: string; undo?: boolean; event?: AppEvent },
  ) => void;
  setUi: (patch: Partial<UiState>) => void;
  go: (tab: Tab) => void;
  emit: (e: AppEvent, detail?: string) => void;
  onEvent: (fn: (e: AppEvent, detail?: string) => void) => () => void;
  toast: (text: string, undo?: () => void) => void;
  toasts: Toast[];
  dismissToast: (id: number) => void;
  resetDemo: () => void;
  sheet: string | null;
  openSheet: (id: string | null) => void;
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

/* La version test garde son propre état, à part, avec une distribution fictive. */
function storageFor(
  edition: Edition,
): Storage | { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void } {
  if (edition === 'complete') return window.localStorage;
  return {
    getItem: (k) => window.localStorage.getItem(`${k}.public`),
    setItem: (k, v) => window.localStorage.setItem(`${k}.public`, v),
  };
}
function freshStore(edition: Edition): PrototypeStoreState {
  const s = createInitialPrototypeStore();
  return edition === 'public' ? fictionalize(s) : s;
}

export function MyrteProvider({ children }: { children: ReactNode }): JSX.Element {
  const [ui, setUiState] = useState<UiState>(readInitialUi);
  const [store, setStore] = useState<PrototypeStoreState>(() => {
    const loaded = loadPrototypeStore(storageFor(ui.edition));
    return ui.edition === 'public' ? fictionalize(loaded) : loaded;
  });
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [sheet, openSheet] = useState<string | null>(null);
  const listeners = useRef(new Set<(e: AppEvent, d?: string) => void>());
  const toastId = useRef(0);

  useEffect(() => savePrototypeStore(store, storageFor(ui.edition)), [store, ui.edition]);
  useEffect(() => {
    try {
      window.localStorage.setItem(uiKey(ui.edition), JSON.stringify(ui));
    } catch {
      /* stockage indisponible : la démo continue sans mémoire */
    }
  }, [ui]);

  const persona: ActivePersonaId = ui.persona === 'admin' ? 'axel' : ui.persona;

  const emit = useCallback((e: AppEvent, d?: string) => {
    listeners.current.forEach((fn) => fn(e, d));
  }, []);
  const onEvent = useCallback((fn: (e: AppEvent, d?: string) => void) => {
    listeners.current.add(fn);
    return () => {
      listeners.current.delete(fn);
    };
  }, []);

  const dismissToast = useCallback(
    (id: number) => setToasts((t) => t.filter((x) => x.id !== id)),
    [],
  );
  const toast = useCallback(
    (text: string, undo?: () => void) => {
      toastId.current += 1;
      const id = toastId.current;
      setToasts((t) => [...t.slice(-1), { id, text, ...(undo ? { undo } : {}) }]);
      window.setTimeout(() => dismissToast(id), undo ? 6000 : 3600);
    },
    [dismissToast],
  );

  const storeRef = useRef(store);
  storeRef.current = store;
  const apply = useCallback<MyrteCtx['apply']>(
    (fn, opts) => {
      const prev = storeRef.current;
      const next = fn(prev);
      storeRef.current = next;
      setStore(next);
      if (opts?.toast) {
        const undo = opts.undo
          ? () => {
              storeRef.current = prev;
              setStore(prev);
              emit('session.undo');
            }
          : undefined;
        toast(opts.toast, undo);
      }
      if (opts?.event) emit(opts.event);
    },
    [emit, toast],
  );

  const setUi = useCallback(
    (patch: Partial<UiState>) => setUiState((u) => ({ ...u, ...patch })),
    [],
  );
  const uiRef = useRef(ui);
  uiRef.current = ui;
  const go = useCallback(
    (tab: Tab) => {
      const cur = uiRef.current.tab;
      if (cur === tab) return;
      const dir =
        TABS.findIndex((t) => t.id === tab) > TABS.findIndex((t) => t.id === cur) ? 1 : -1;
      withViewTransition(() => setUiState((x) => ({ ...x, tab })), dir);
      emit('tab.change', tab);
    },
    [emit],
  );

  const resetDemo = useCallback(() => {
    const fresh = freshStore(uiRef.current.edition);
    storeRef.current = fresh;
    setStore(fresh);
    openSheet(null);
    toast('Démo remise à zéro');
  }, [toast]);

  const nm = useCallback(
    (text: string) => (ui.edition === 'public' ? fictionText(text) : text),
    [ui.edition],
  );
  const value = useMemo<MyrteCtx>(
    () => ({
      store,
      ui,
      persona,
      apply,
      setUi,
      go,
      emit,
      onEvent,
      toast,
      toasts,
      dismissToast,
      resetDemo,
      sheet,
      openSheet,
      nm,
    }),
    [
      store,
      ui,
      persona,
      apply,
      setUi,
      go,
      emit,
      onEvent,
      toast,
      toasts,
      dismissToast,
      resetDemo,
      sheet,
      nm,
    ],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/* ---------- Lectures dérivées ---------- */

export function sessionsOf(store: PrototypeStoreState, p: ActivePersonaId): SessionRecord[] {
  return store.sessions.filter((s) => s.personaId === p);
}

export function todayOf(store: PrototypeStoreState, p: ActivePersonaId): SessionRecord | undefined {
  return store.sessions.find((s) => s.personaId === p && s.isToday);
}

export function dayIndexOf(label: string): number {
  const k = label.trim().slice(0, 3).toLowerCase();
  return ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'].indexOf(k);
}

export function markOf(s: SessionRecord): MarkState {
  switch (s.status) {
    case 'completed_as_planned':
    case 'completed_plus':
      return 'done';
    case 'completed_adapted':
      return s.usedPlanB || s.adaptationType === 'plan_b' ? 'planb' : 'adapted';
    case 'rest_decision':
      return 'rest';
    case 'cancelled':
      return 'cancelled';
    default:
      return s.isToday ? 'now' : 'planned';
  }
}

export const MARK_LABEL: Record<MarkState, string> = {
  done: 'Faite',
  planb: 'Sauvée par le Plan B',
  adapted: 'Adaptée',
  rest: 'Repos choisi',
  cancelled: 'Annulée',
  now: 'Ce soir',
  planned: 'Prévue',
  off: 'Libre',
};

export function isDone(s: SessionRecord): boolean {
  return (
    s.status === 'completed_as_planned' ||
    s.status === 'completed_plus' ||
    s.status === 'completed_adapted'
  );
}

export function fmtMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`;
}

export function fmtKm(km: number): string {
  return `${String(Math.round(km * 10) / 10).replace('.', ',')} km`;
}

export function initials(name: string): string {
  return name
    .split(/[\s.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0]?.toUpperCase() ?? '')
    .join('');
}
