/// <reference types="vite/client" />
declare module '@myrte/ui/*.css';
interface ImportMetaEnv {
  /** Projet Supabase de la liste d'attente (facultatif : sans lui, secours Netlify). */
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}
