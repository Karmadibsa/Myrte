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

export const PUBLIC_PERSONAS: readonly PersonaInfo[] = PERSONAS.filter((p) => p.id !== 'admin');

export function isStandaloneAdminLocation(search = '', hash = ''): boolean {
  try {
    if (search) {
      const normalizedSearch = search.startsWith('?') ? search.slice(1) : search;
      if (new URLSearchParams(normalizedSearch).get('admin') === '1') {
        return true;
      }
    }
  } catch {
    // Ignore malformed query strings
  }
  const cleanHash = hash.trim().toLowerCase();
  return cleanHash === '#admin' || cleanHash === '#/admin';
}

export type AccentThemeId = 'myrte' | 'foret' | 'ardoise' | 'argile';
export type UiDensityId = 'comfortable' | 'compact';
export type CoachToneId = 'apaisant' | 'encourageant' | 'factuel';

export interface UiCustomizationPrefs {
  accentTheme: AccentThemeId;
  uiDensity: UiDensityId;
  coachTone: CoachToneId;
}

export interface AccentThemeOption {
  id: AccentThemeId;
  label: string;
  swatchHex: string;
  description: string;
}

export const ACCENT_THEME_OPTIONS: readonly AccentThemeOption[] = [
  {
    id: 'myrte',
    label: 'Myrte',
    swatchHex: '#4b2bb8',
    description: 'Violet botanique sobre, contraste élevé',
  },
  {
    id: 'foret',
    label: 'Forêt',
    swatchHex: '#1f6349',
    description: 'Vert sapin apaisant et naturel',
  },
  {
    id: 'ardoise',
    label: 'Ardoise',
    swatchHex: '#2b4c7e',
    description: 'Bleu minéral discret et lisible',
  },
  {
    id: 'argile',
    label: 'Terre d’argile',
    swatchHex: '#8c4627',
    description: 'Terracotta minéral chaleureux sans excès',
  },
];

export const UI_CUSTOMIZATION_STORAGE_KEY = 'myrte.prototype.v3.customization';

export const DEFAULT_UI_CUSTOMIZATION: UiCustomizationPrefs = {
  accentTheme: 'myrte',
  uiDensity: 'comfortable',
  coachTone: 'apaisant',
};

const VALID_ACCENTS = new Set<AccentThemeId>(['myrte', 'foret', 'ardoise', 'argile']);
const VALID_DENSITIES = new Set<UiDensityId>(['comfortable', 'compact']);
const VALID_COACH_TONES = new Set<CoachToneId>(['apaisant', 'encourageant', 'factuel']);

export function loadUiCustomization(storage?: StorageLike | null): UiCustomizationPrefs {
  const store =
    storage !== undefined
      ? storage
      : typeof globalThis !== 'undefined' && 'localStorage' in globalThis
        ? globalThis.localStorage
        : null;

  if (!store) return { ...DEFAULT_UI_CUSTOMIZATION };
  try {
    const raw = store.getItem(UI_CUSTOMIZATION_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_UI_CUSTOMIZATION };
    const parsed = JSON.parse(raw) as Partial<UiCustomizationPrefs>;
    return {
      accentTheme:
        parsed.accentTheme && VALID_ACCENTS.has(parsed.accentTheme)
          ? parsed.accentTheme
          : DEFAULT_UI_CUSTOMIZATION.accentTheme,
      uiDensity:
        parsed.uiDensity && VALID_DENSITIES.has(parsed.uiDensity)
          ? parsed.uiDensity
          : DEFAULT_UI_CUSTOMIZATION.uiDensity,
      coachTone:
        parsed.coachTone && VALID_COACH_TONES.has(parsed.coachTone)
          ? parsed.coachTone
          : DEFAULT_UI_CUSTOMIZATION.coachTone,
    };
  } catch {
    return { ...DEFAULT_UI_CUSTOMIZATION };
  }
}

export function saveUiCustomization(
  prefs: UiCustomizationPrefs,
  storage?: StorageLike | null,
): void {
  const store =
    storage !== undefined
      ? storage
      : typeof globalThis !== 'undefined' && 'localStorage' in globalThis
        ? globalThis.localStorage
        : null;
  if (!store) return;
  try {
    store.setItem(UI_CUSTOMIZATION_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export interface AppTabInfo {
  id: AppTabId;
  label: string;
  intent: string;
}

export const APP_TABS: readonly AppTabInfo[] = [
  { id: 'today', label: "Aujourd'hui", intent: 'Agir sur ma semaine' },
  { id: 'circle', label: 'Cercle', intent: 'Soutenir et partager' },
  { id: 'goals', label: 'Objectifs', intent: 'Préparer mes repères' },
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
