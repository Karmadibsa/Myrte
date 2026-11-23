export type ViewMode = 'landing' | 'app';
export type ViewportMode = 'desktop' | 'mobile';
export type ThemeMode = 'light' | 'dark';
export type PersonaId = 'axel' | 'prisca' | 'stephane' | 'new_user' | 'admin';
export type AppTabId = 'today' | 'circle' | 'goals' | 'summary' | 'profile';

export interface PersonaInfo {
  id: PersonaId;
  label: string;
  shortLabel: string;
  role: string;
  rhythmSummary: string;
  locationLabel: string;
}

export const PERSONAS: readonly PersonaInfo[] = [
  {
    id: 'axel',
    label: 'Axel (Pratiquant régulier, 4 séances/sem.)',
    shortLabel: 'Axel · Régulier',
    role: 'Créateur (hors stats) · Course / Trail / Renfo',
    rhythmSummary: '4 séances/sem. · Lunéville / Nancy',
    locationLabel: 'Lunéville (+15 km)',
  },
  {
    id: 'prisca',
    label: 'Prisca (Ami proche, 2–3 séances/sem.)',
    shortLabel: 'Prisca · Ami proche',
    role: 'Binôme & SOS Coup de mou · Course EF / Marche',
    rhythmSummary: '2 à 3 séances/sem. · Défi relatif & Bingo',
    locationLabel: 'Lunéville (+10 km)',
  },
  {
    id: 'stephane',
    label: 'Stéphane (Collègue, horaires chargés & Plan B)',
    shortLabel: 'Stéphane · Horaires chargés',
    role: 'Adaptation & Plan de secours · Pause midi / Après travail',
    rhythmSummary: '2 séances/sem. · Plan B activé régulièrement',
    locationLabel: 'Nancy (+10 km)',
  },
  {
    id: 'new_user',
    label: 'Nouvel inscrit (Parcours J0 & Questionnaire T0)',
    shortLabel: 'Nouvel inscrit · J0',
    role: 'Parcours onboarding & consentement dissocié',
    rhythmSummary: 'Découverte · study_opt_in testable',
    locationLabel: 'À configurer',
  },
  {
    id: 'admin',
    label: 'Admin Chercheur (apps/admin pseudonymisé)',
    shortLabel: 'Admin · Chercheur',
    role: 'Suivi P01..P10 · H1/H2 & export RGPD',
    rhythmSummary: 'Synthèse pilote (hors compte créateur)',
    locationLabel: 'EPITECH Nancy',
  },
];

export interface AppTabInfo {
  id: AppTabId;
  label: string;
  intent: string;
}

export const APP_TABS: readonly AppTabInfo[] = [
  { id: 'today', label: "Aujourd'hui", intent: 'Agir sur ma semaine' },
  { id: 'circle', label: 'Cercle & Défis', intent: 'Soutenir et partager' },
  { id: 'goals', label: 'Objectifs & Routine', intent: 'Préparer mes repères' },
  { id: 'summary', label: 'Bilan', intent: 'Comprendre mes flux' },
  { id: 'profile', label: 'Profil', intent: 'Gérer confidentialité & données' },
];

export interface PrototypePrefs {
  viewMode: ViewMode;
  viewportMode: ViewportMode;
  theme: ThemeMode;
  persona: PersonaId;
  activeTab: AppTabId;
}

export const STORAGE_KEY = 'myrte.prototype.v2.prefs';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function resolveDefaultViewport(windowWidth?: number): ViewportMode {
  if (typeof windowWidth === 'number' && windowWidth > 0 && windowWidth < 768) {
    return 'mobile';
  }
  return 'desktop';
}

export function getPersonaInfo(id: PersonaId): PersonaInfo {
  return PERSONAS.find((p) => p.id === id) ?? PERSONAS[0]!;
}

export function getAppTabInfo(id: AppTabId): AppTabInfo {
  return APP_TABS.find((t) => t.id === id) ?? APP_TABS[0]!;
}

const VALID_VIEWS = new Set<ViewMode>(['landing', 'app']);
const VALID_VIEWPORTS = new Set<ViewportMode>(['desktop', 'mobile']);
const VALID_THEMES = new Set<ThemeMode>(['light', 'dark']);
const VALID_PERSONAS = new Set<PersonaId>(PERSONAS.map((p) => p.id));
const VALID_TABS = new Set<AppTabId>(APP_TABS.map((t) => t.id));

export function createDefaultPrefs(windowWidth?: number): PrototypePrefs {
  return {
    viewMode: 'landing',
    viewportMode: resolveDefaultViewport(windowWidth),
    theme: 'light',
    persona: 'axel',
    activeTab: 'today',
  };
}

export function loadPrototypePrefs(
  storage?: StorageLike | null,
  windowWidth?: number,
): PrototypePrefs {
  const defaults = createDefaultPrefs(windowWidth);
  const store =
    storage !== undefined
      ? storage
      : typeof globalThis !== 'undefined' && 'localStorage' in globalThis
        ? globalThis.localStorage
        : null;

  if (!store) return defaults;

  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PrototypePrefs>;
    return {
      viewMode:
        parsed.viewMode && VALID_VIEWS.has(parsed.viewMode) ? parsed.viewMode : defaults.viewMode,
      viewportMode:
        parsed.viewportMode && VALID_VIEWPORTS.has(parsed.viewportMode)
          ? parsed.viewportMode
          : defaults.viewportMode,
      theme: parsed.theme && VALID_THEMES.has(parsed.theme) ? parsed.theme : defaults.theme,
      persona:
        parsed.persona && VALID_PERSONAS.has(parsed.persona) ? parsed.persona : defaults.persona,
      activeTab:
        parsed.activeTab && VALID_TABS.has(parsed.activeTab)
          ? parsed.activeTab
          : defaults.activeTab,
    };
  } catch {
    return defaults;
  }
}

export function savePrototypePrefs(prefs: PrototypePrefs, storage?: StorageLike | null): void {
  const store =
    storage !== undefined
      ? storage
      : typeof globalThis !== 'undefined' && 'localStorage' in globalThis
        ? globalThis.localStorage
        : null;
  if (!store) return;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode restriction errors in prototype preview
  }
}
