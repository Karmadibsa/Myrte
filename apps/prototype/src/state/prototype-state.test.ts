import { describe, expect, it } from 'vitest';
import {
  APP_TABS,
  DEFAULT_UI_CUSTOMIZATION,
  PERSONAS,
  PUBLIC_PERSONAS,
  STORAGE_KEY,
  UI_CUSTOMIZATION_STORAGE_KEY,
  createDefaultPrefs,
  getAppTabInfo,
  getPersonaInfo,
  isStandaloneAdminLocation,
  loadPrototypePrefs,
  loadUiCustomization,
  resolveDefaultViewport,
  savePrototypePrefs,
  saveUiCustomization,
  type PrototypePrefs,
  type StorageLike,
  type UiCustomizationPrefs,
} from './prototype-state';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

describe('prototype-state', () => {
  it('resolves mobile viewport below 768px and desktop otherwise', () => {
    expect(resolveDefaultViewport(390)).toBe('mobile');
    expect(resolveDefaultViewport(767)).toBe('mobile');
    expect(resolveDefaultViewport(768)).toBe('desktop');
    expect(resolveDefaultViewport(1440)).toBe('desktop');
    expect(resolveDefaultViewport(undefined)).toBe('desktop');
  });

  it('provides defaults when storage is absent or malformed', () => {
    expect(loadPrototypePrefs(null, 1280)).toEqual(createDefaultPrefs(1280));

    const badStorage = createMemoryStorage();
    badStorage.setItem(STORAGE_KEY, '{not-valid-json');
    expect(loadPrototypePrefs(badStorage, 390)).toEqual({
      viewMode: 'landing',
      viewportMode: 'mobile',
      theme: 'light',
      persona: 'axel',
      activeTab: 'today',
    });
  });

  it('persists and restores valid prototype preferences safely', () => {
    const store = createMemoryStorage();
    const next: PrototypePrefs = {
      viewMode: 'app',
      viewportMode: 'mobile',
      theme: 'dark',
      persona: 'prisca',
      activeTab: 'summary',
    };
    savePrototypePrefs(next, store);
    expect(loadPrototypePrefs(store, 1440)).toEqual(next);
  });

  it('ignores unknown field values loaded from older snapshots', () => {
    const store = createMemoryStorage();
    store.setItem(
      STORAGE_KEY,
      JSON.stringify({
        viewMode: 'invalid',
        viewportMode: 'tablet',
        theme: 'sepia',
        persona: 'unknown',
        activeTab: 'billing',
      }),
    );
    expect(loadPrototypePrefs(store, 1200)).toEqual(createDefaultPrefs(1200));
  });

  it('exposes the expected personas and 5 intent tabs', () => {
    expect(PERSONAS.map((p) => p.id)).toEqual(['axel', 'prisca', 'stephane', 'new_user', 'admin']);
    expect(PUBLIC_PERSONAS.map((p) => p.id)).toEqual(['axel', 'prisca', 'stephane', 'new_user']);
    expect(APP_TABS.map((t) => t.id)).toEqual(['today', 'circle', 'goals', 'summary', 'profile']);
    expect(getPersonaInfo('stephane').shortLabel).toContain('Stéphane');
    expect(getAppTabInfo('summary').intent).toBe('Comprendre mes flux');
  });

  it('detects standalone local admin mode strictly from ?admin=1 or #admin', () => {
    expect(isStandaloneAdminLocation('', '')).toBe(false);
    expect(isStandaloneAdminLocation('?foo=bar', '')).toBe(false);
    expect(isStandaloneAdminLocation('?admin=0', '')).toBe(false);
    expect(isStandaloneAdminLocation('?admin=1', '')).toBe(true);
    expect(isStandaloneAdminLocation('', '#admin')).toBe(true);
    expect(isStandaloneAdminLocation('', '#/admin')).toBe(true);
  });

  it('persists UI customization safely with fallback for invalid values', () => {
    const store = createMemoryStorage();
    expect(loadUiCustomization(store)).toEqual(DEFAULT_UI_CUSTOMIZATION);

    const custom: UiCustomizationPrefs = {
      accentTheme: 'foret',
      uiDensity: 'compact',
      coachTone: 'encourageant',
    };
    saveUiCustomization(custom, store);
    expect(loadUiCustomization(store)).toEqual(custom);

    store.setItem(
      UI_CUSTOMIZATION_STORAGE_KEY,
      JSON.stringify({ accentTheme: 'neon_pink', uiDensity: 'huge', coachTone: 'harsh' }),
    );
    expect(loadUiCustomization(store)).toEqual(DEFAULT_UI_CUSTOMIZATION);
  });
});
