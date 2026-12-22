import { createClient } from 'npm:@supabase/supabase-js@2.117.2';
import { serverKey } from '../_shared/server-key.ts';

// Compteurs agrégés de l'installation sur téléphone (migration 0135). Appelée par le navigateur
// avec la clé publique ; la fonction utilise le rôle de service pour appeler la RPC, car `anon`
// n'a aucun EXECUTE direct sur les RPC applicatives.
// Corps JSON : { event: 'gate_shown' | 'installed' }. Aucun identifiant, rien n'est journalisé.

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
const serviceRoleKey = serverKey();
const allowedOrigins = (
  Deno.env.get('INSTALL_EVENT_ALLOWED_ORIGINS') ??
  Deno.env.get('WAITLIST_ALLOWED_ORIGINS') ??
  ''
)
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function corsHeaders(origin: string | null) {
  const allowed = origin && allowedOrigins.includes(origin) ? origin : (allowedOrigins[0] ?? '');
  return {
    'access-control-allow-origin': allowed,
    'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info',
    'access-control-allow-methods': 'POST, OPTIONS',
    vary: 'origin',
  };
}

function reply(body: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...corsHeaders(origin) },
  });
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  if (req.method === 'OPTIONS')
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  if (req.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405, origin);
  // Une origine inconnue ne compte pas : on répond « ok » sans rien écrire.
  if (!origin || !allowedOrigins.includes(origin)) return reply({ ok: true }, 200, origin);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply({ error: 'invalid_json' }, 400, origin);
  }
  const { error } = await supabase.rpc('record_install_event', {
    p_event: typeof body.event === 'string' ? body.event : '',
  });
  if (error)
    return reply(
      { error: error.message === 'invalid_event' ? 'invalid_event' : 'error' },
      error.message === 'invalid_event' ? 400 : 500,
      origin,
    );
  return reply({ ok: true }, 200, origin);
});
