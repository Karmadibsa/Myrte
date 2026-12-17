import { useEffect, useState } from 'react';

export type WebTheme = 'light' | 'dark';

export function useWebTheme(): { theme: WebTheme; toggle: () => void } {
  const [theme, setTheme] = useState<WebTheme>(() => {
    try {
      const saved = window.localStorage.getItem('myrte.web.theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      /* stockage indisponible */
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#100e1a' : '#f5f3fa');
    try {
      window.localStorage.setItem('myrte.web.theme', theme);
    } catch {
      /* stockage indisponible */
    }
  }, [theme]);

  return {
    theme,
    toggle: () => setTheme((cur) => (cur === 'dark' ? 'light' : 'dark')),
  };
}
