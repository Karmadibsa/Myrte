/**
 * Remplace `@supabase/realtime-js` dans l'appli (alias de vite.config.ts) : Myrte n'ouvre aucune
 * connexion en temps réel, et ce module pèse environ 15 Ko gzippés au premier chargement.
 * supabase-js crée ce client et lui transmet la session ; tout autre usage échoue clairement.
 * Pour utiliser le temps réel un jour : retirer l'alias.
 */
export class RealtimeClient {
  setAuth(): Promise<void> {
    return Promise.resolve();
  }

  getChannels(): [] {
    return [];
  }

  removeAllChannels(): Promise<[]> {
    return Promise.resolve([]);
  }

  channel(): never {
    throw new Error('Temps réel désactivé : voir apps/web/src/lib/no-realtime.ts');
  }
}
