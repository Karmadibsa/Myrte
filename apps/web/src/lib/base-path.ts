/**
 * Chemin sous lequel l'app est servie : « » en autonome, « /app » dans le site unique
 * (vitrine /, maquette /demo, app /app). Vient de `base` dans vite.config.ts.
 */
export const BASE_PATH: string = import.meta.env.BASE_URL.replace(/\/+$/, '');

/** Adresse absolue d'une route de l'app (e-mails d'authentification, lien d'invitation). */
export function appUrl(route: string): string {
  return `${window.location.origin}${BASE_PATH}${route}`;
}
