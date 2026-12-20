import type { SupabaseClient } from '@supabase/supabase-js';

export type InstallEvent = 'gate_shown' | 'installed';

/** Compteur agrégé et anonyme (migration 0135) : aucun identifiant n'est envoyé. Passe par la
 *  fonction serveur `install-event`, car `anon` n'a aucun EXECUTE direct sur les RPC. */
export async function recordInstallEvent(client: SupabaseClient, event: InstallEvent) {
  return client.functions.invoke('install-event', { body: { event } });
}

export type InstallFunnel = {
  gate_shown: number;
  installed: number;
  by_day: Array<{ day: string; event: InstallEvent; total: number }>;
};

export async function getAdminInstallFunnel(client: SupabaseClient) {
  return client.rpc('admin_install_funnel');
}
