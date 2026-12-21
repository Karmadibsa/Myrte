/* Installation sur l'écran d'accueil et repérage du téléphone. */
export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia?.('(display-mode: standalone)').matches || nav.standalone === true;
}

/** Vrai téléphone (pas la vue téléphone simulée sur ordinateur). */
export function isRealPhone(): boolean {
  return window.matchMedia?.('(max-width: 899px) and (pointer: coarse)').matches ?? false;
}

export function platformHint(): 'ios' | 'android' | 'other' {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'other';
}

/** Navigateurs intégrés (Messenger, Instagram…) : ils ne savent pas installer d'application. */
export function isInAppBrowser(): boolean {
  return /FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok|LinkedInApp/i.test(navigator.userAgent);
}

export function registerServiceWorker(): void {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}
