import { createClient } from 'npm:@supabase/supabase-js@2.117.2';
import { serverKey } from '../_shared/server-key.ts';

// Liste d'attente publique (migration 0117). Appelée par le navigateur avec la clé
// publique ; la fonction utilise le rôle de service pour appeler les RPC, car
// `anon` n'a aucun EXECUTE direct sur les RPC applicatives.
// Corps JSON : { action: 'join', email, consent, source?, studyInterest?, noticeVersion? }
//          ou { action: 'leave', token }.
// Aucune adresse n'est écrite dans les journaux.

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
const serviceRoleKey = serverKey();
const allowedOrigins = (Deno.env.get('WAITLIST_ALLOWED_ORIGINS') ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const ERROR_STATUS: Record<string, number> = {
  consent_required: 400,
  invalid_email: 400,
  invalid_source: 400,
  invalid_notice_version: 400,
  invalid_token: 400,
  waitlist_full: 503,
};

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

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply({ error: 'invalid_json' }, 400, origin);
  }

  if (body.action === 'join') {
    const { error } = await supabase.rpc('join_waitlist', {
      p_email: typeof body.email === 'string' ? body.email : '',
      p_consent: body.consent === true,
      p_source: typeof body.source === 'string' ? body.source : 'signup_closed',
      p_notice_version: typeof body.noticeVersion === 'string' ? body.noticeVersion : 'notice-v2',
      p_study_interest: typeof body.studyInterest === 'boolean' ? body.studyInterest : null,
    });
    if (error) {
      const code = ERROR_STATUS[error.message] ? error.message : 'waitlist_error';
      return reply({ error: code }, ERROR_STATUS[code] ?? 500, origin);
    }
    return reply({ ok: true }, 200, origin);
  }

  if (body.action === 'leave') {
    const { error } = await supabase.rpc('leave_waitlist', {
      p_token: typeof body.token === 'string' ? body.token : null,
    });
    if (error) {
      const code = ERROR_STATUS[error.message] ? error.message : 'waitlist_error';
      return reply({ error: code }, ERROR_STATUS[code] ?? 500, origin);
    }
    return reply({ ok: true }, 200, origin);
  }

  return reply({ error: 'unknown_action' }, 400, origin);
});
