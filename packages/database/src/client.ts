import { createClient } from '@supabase/supabase-js';

// Database types are generated after the local Supabase stack starts (`pnpm db:types`).
// Until then the client stays unparameterized so bootstrap/auth code can compile without a stale handwritten schema.
export function createMyrteSupabaseClient(url: string, publishableKey: string) {
  return createClient(url, publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
}
