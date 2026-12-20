/**
 * Réglages du site unique (vitrine /, maquette /demo, vraie app /app).
 * Tout se règle à la construction, sans toucher au code :
 *   VITE_UNIFIED_SITE=true   la racine « / » est la version testeurs (vitrine + « Tester Myrte »)
 *   VITE_SHOW_LOGIN=true     affiche « Connexion » vers l'app (à activer à l'ouverture de l'étude)
 *   VITE_APP_PATH=/app       adresse de la vraie app
 */
const env = import.meta.env;

export const UNIFIED_SITE: boolean = env.VITE_UNIFIED_SITE === 'true';
export const SHOW_LOGIN: boolean = env.VITE_SHOW_LOGIN === 'true';
export const APP_PATH: string = (env.VITE_APP_PATH ?? '/app').replace(/\/+$/, '');

/** Adresse de la page de connexion de la vraie app. */
export const LOGIN_URL = `${APP_PATH}/connexion`;

/** « /demo » ouvre la maquette complète (tous les profils, questionnaires, vue chercheur). */
export const isDemoPath = (pathname: string): boolean =>
  pathname === '/demo' || pathname.startsWith('/demo/');
