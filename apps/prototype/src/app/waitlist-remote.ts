/* Liste d'attente réelle (migration 0117, fonction `join_waitlist`, appelable sans compte).
   La maquette appelle la fonction par l'API REST de Supabase quand `VITE_SUPABASE_URL` et
   `VITE_SUPABASE_PUBLISHABLE_KEY` sont définies. Sans elles, ou si la base ne répond pas, l'appelant
   se rabat sur le formulaire Netlify : aucune adresse n'est perdue. */

export type RemoteWaitlistResult =
  /** Inscrit dans la base. */
  | 'ok'
  /** Base non configurée ou injoignable : utiliser le secours Netlify. */
  | 'unavailable'
  /** La liste est complète (54000). */
  | 'full'
  /** Adresse ou consentement refusés par la base (22023). */
  | 'invalid';

interface Env {
  url?: string;
  key?: string;
}

export function waitlistEnv(): Env {
  const e = import.meta.env as Record<string, string | undefined>;
  const url = e.VITE_SUPABASE_URL?.replace(/\/+$/, '');
  const key = e.VITE_SUPABASE_PUBLISHABLE_KEY;
  return { ...(url ? { url } : {}), ...(key ? { key } : {}) };
}

/** Traduit la réponse de PostgREST en résultat simple (fonction pure, testée). */
export function interpretWaitlistResponse(status: number, body: unknown): RemoteWaitlistResult {
  if (status >= 200 && status < 300) return 'ok';
  const code = body && typeof body === 'object' ? (body as { code?: unknown }).code : undefined;
  if (code === '54000') return 'full';
  if (code === '22023') return 'invalid';
  return 'unavailable';
}

export async function joinWaitlistRemote(
  input: { email: string; studyInterest: boolean },
  env: Env = waitlistEnv(),
  doFetch: typeof fetch = fetch,
): Promise<RemoteWaitlistResult> {
  if (!env.url || !env.key) return 'unavailable';
  try {
    const r = await doFetch(`${env.url}/rest/v1/rpc/join_waitlist`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: env.key,
        Authorization: `Bearer ${env.key}`,
      },
      body: JSON.stringify({
        p_email: input.email,
        p_consent: true,
        p_source: 'landing',
        p_study_interest: input.studyInterest,
      }),
    });
    const body: unknown = await r.json().catch(() => null);
    return interpretWaitlistResponse(r.status, body);
  } catch {
    return 'unavailable';
  }
}
