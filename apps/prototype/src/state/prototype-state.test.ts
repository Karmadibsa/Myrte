import { describe, expect, it } from 'vitest';
import {
  APP_TABS,
  PERSONAS,
  STORAGE_KEY,
  createDefaultPrefs,
  getAppTabInfo,
  getPersonaInfo,
  loadPrototypePrefs,
  resolveDefaultViewport,
  savePrototypePrefs,
  type PrototypePrefs,
  type StorageLike,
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
    expect(APP_TABS.map((t) => t.id)).toEqual(['today', 'circle', 'goals', 'summary', 'profile']);
    expect(getPersonaInfo('stephane').shortLabel).toContain('Stéphane');
    expect(getAppTabInfo('summary').intent).toBe('Comprendre mes flux');
  });
});
