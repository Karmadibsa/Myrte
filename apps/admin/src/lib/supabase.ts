import { createMyrteSupabaseClient } from '@myrte/database';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createDemoClient } from '../demo/demo-client';

/** Build de démonstration : `VITE_ADMIN_DEMO=1`, fausses données, aucune connexion à Supabase. */
export const IS_DEMO = import.meta.env.VITE_ADMIN_DEMO === '1';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

function createClient(): SupabaseClient {
  if (IS_DEMO) return createDemoClient();
  if (!url || !publishableKey) {
    throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY');
  }
  return createMyrteSupabaseClient(url, publishableKey);
}

export const supabase = createClient();
