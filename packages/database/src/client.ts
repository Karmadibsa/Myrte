import { createClient } from '@supabase/supabase-js';

// Database types are generated after the local Supabase stack starts (`pnpm db:types`).
// Until then the client stays unparameterized so bootstrap/auth code can compile without a stale handwritten schema.
export function createMyrteSupabaseClient(url: string, publishableKey: string) {
  return createClient(url, publishableKey, {
    // Pas de nouvelle tentative silencieuse des lectures : l'interface affiche
    // elle-même un état d'erreur explicite avec « Réessayer », et n'envoie jamais
    // deux fois une lecture sans que la personne le sache.
    db: { retry: false },
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
}
