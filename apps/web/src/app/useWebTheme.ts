import { useEffect, useSyncExternalStore } from 'react';

export type WebTheme = 'light' | 'dark';
/** What the person chose in the settings: follow the device by default. */
export type ThemePreference = 'system' | WebTheme;

const KEY = 'myrte.web.theme';
const listeners = new Set<() => void>();

function readPreference(): ThemePreference {
  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    /* stockage indisponible */
  }
  return 'system';
}

const darkQuery = () => window.matchMedia?.('(prefers-color-scheme: dark)');

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const query = darkQuery();
  query?.addEventListener('change', listener);
  return () => {
    listeners.delete(listener);
    query?.removeEventListener('change', listener);
  };
}

export function setThemePreference(preference: ThemePreference): void {
  try {
    if (preference === 'system') window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, preference);
  } catch {
    /* stockage indisponible : le choix vaut pour cette page seulement */
  }
  current = preference;
  listeners.forEach((listener) => listener());
}

let current: ThemePreference | null = null;
const preferenceSnapshot = () => (current ??= readPreference());
const deviceDarkSnapshot = () => darkQuery()?.matches ?? false;

export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(subscribe, preferenceSnapshot, () => 'system');
}

/** The theme shown, applied to the whole document. */
export function useWebTheme(): WebTheme {
  const preference = useThemePreference();
  const deviceDark = useSyncExternalStore(subscribe, deviceDarkSnapshot, () => false);
  const theme: WebTheme = preference === 'system' ? (deviceDark ? 'dark' : 'light') : preference;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#100e1a' : '#f5f3fa');
  }, [theme]);

  return theme;
}
