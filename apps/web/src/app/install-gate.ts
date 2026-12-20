/** Décision du 20/12/2026 : sur téléphone, Myrte ne s'utilise qu'installée (notifications du Plan B).
 *  Sur ordinateur, l'installation reste libre. */

export interface InstallEnv {
  /** Vrai téléphone : écran étroit et pointeur tactile. */
  phone: boolean;
  /** Ouverte depuis l'icône de l'écran d'accueil. */
  standalone: boolean;
  /** HTTPS ou localhost : sinon l'installation est impossible et rien ne sert de la demander. */
  secure: boolean;
  pathname: string;
}

/** Pages qui restent lisibles sans installer : textes légaux et liens reçus par e-mail. */
const OPEN_PATHS = [
  '/mentions-legales',
  '/confidentialite',
  '/cgu',
  '/aide',
  '/nouveau-mot-de-passe',
  '/liste-attente/quitter',
];

export function installGateNeeded(env: InstallEnv): boolean {
  if (!env.phone || env.standalone || !env.secure) return false;
  return !OPEN_PATHS.some((p) => env.pathname === p || env.pathname.endsWith(p));
}

export type InstallPlatform = 'ios' | 'android' | 'in-app' | 'other';

/** Les navigateurs intégrés (Instagram, Messenger…) ne savent pas installer d'application. */
export function installPlatform(userAgent: string): InstallPlatform {
  if (/FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok|LinkedInApp|WhatsApp/i.test(userAgent))
    return 'in-app';
  if (/iPhone|iPad|iPod/i.test(userAgent)) return 'ios';
  if (/Android/i.test(userAgent)) return 'android';
  return 'other';
}

export function readInstallEnv(pathname: string): InstallEnv {
  const nav = navigator as Navigator & { standalone?: boolean };
  return {
    phone: window.matchMedia?.('(max-width: 899px) and (pointer: coarse)').matches ?? false,
    standalone:
      window.matchMedia?.('(display-mode: standalone)').matches === true || nav.standalone === true,
    secure: window.isSecureContext,
    pathname,
  };
}
