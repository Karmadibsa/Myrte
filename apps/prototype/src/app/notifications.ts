/* Notifications et installation PWA. Sur iPhone, les notifications web ne marchent
   que dans l'application installée sur l'écran d'accueil (iOS 16.4 et plus). */

export type NotifState = 'granted' | 'denied' | 'default' | 'unsupported';

export function notificationState(): NotifState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission as NotifState;
}

export async function askNotificationPermission(): Promise<NotifState> {
  if (!('Notification' in window)) return 'unsupported';
  try {
    return (await Notification.requestPermission()) as NotifState;
  } catch {
    return notificationState();
  }
}

export async function showDemoNotification(title: string, body: string): Promise<void> {
  if (notificationState() !== 'granted') return;
  const reg = await navigator.serviceWorker?.getRegistration();
  if (reg)
    await reg.showNotification(title, {
      body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'myrte-demo',
    });
  else new Notification(title, { body, icon: '/icon-192.png' });
}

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
