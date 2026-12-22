import { createClient } from 'npm:@supabase/supabase-js@2.117.2';
import { serverKey } from '../_shared/server-key.ts';

// Worker serveur à serveur (migration 0129) : supprime du stockage les photos de
// posts téléversées mais jamais rattachées (abandon, remplacement). Le stockage
// interdit le DELETE SQL ; la suppression passe par son API avec le rôle de service.
// Secrets de fonction : NOTIFICATION_WORKER_SECRET (même secret que les autres workers).
// À planifier une fois par jour avec l'en-tête x-myrte-worker-secret.

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
const serviceRoleKey = serverKey();
const workerSecret = Deno.env.get('NOTIFICATION_WORKER_SECRET') ?? '';

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function timingSafeSecretEquals(provided: string | null, expected: string): Promise<boolean> {
  if (!provided || !expected) return false;
  const encoder = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]).then((hashes) => hashes.map((h) => new Uint8Array(h)));
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

function reply(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405);
  if (!(await timingSafeSecretEquals(req.headers.get('x-myrte-worker-secret'), workerSecret))) {
    return reply({ error: 'forbidden' }, 403);
  }

  const { data, error } = await supabase.rpc('list_orphan_post_photos');
  if (error) return reply({ error: 'list_failed' }, 500);
  const names = ((data ?? []) as { name: string }[]).map((r) => r.name);
  if (names.length === 0) return reply({ removed: 0 }, 200);

  const { error: removeError } = await supabase.storage.from('post-photos').remove(names);
  if (removeError) return reply({ error: 'remove_failed' }, 500);
  return reply({ removed: names.length }, 200);
});
