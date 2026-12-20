/// <reference types="vite/client" />
declare module '@myrte/ui/*.css';
interface ImportMetaEnv {
  /** Site unique : « / » = version testeurs, « /demo » = maquette complète. */
  readonly VITE_UNIFIED_SITE?: string;
  /** Affiche le bouton « Connexion » (lien vers l'app). */
  readonly VITE_SHOW_LOGIN?: string;
  readonly VITE_APP_PATH?: string;
  /** Projet Supabase de la liste d'attente (facultatif : sans lui, secours Netlify). */
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}
