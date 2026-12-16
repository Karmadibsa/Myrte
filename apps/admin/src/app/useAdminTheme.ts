import { useEffect, useState } from 'react';

export type AdminTheme = 'light' | 'dark';

export function useAdminTheme(): { theme: AdminTheme; toggle: () => void } {
  const [theme, setTheme] = useState<AdminTheme>(() => {
    try {
      const saved = window.localStorage.getItem('myrte.admin.theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      /* stockage indisponible */
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    try {
      window.localStorage.setItem('myrte.admin.theme', theme);
    } catch {
      /* stockage indisponible */
    }
  }, [theme]);

  return {
    theme,
    toggle: () => setTheme((cur) => (cur === 'dark' ? 'light' : 'dark')),
  };
}
