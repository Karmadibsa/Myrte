/* Liste d'attente réelle (migration 0117) : la fonction SQL n'est plus appelable sans compte, la
   maquette passe par l'Edge Function `waitlist` de Supabase (`action: 'join'`).
   Sans `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`, ou si la base ne répond pas,
   l'appelant se rabat sur le formulaire Netlify : aucune adresse n'est perdue. */

export type RemoteWaitlistResult =
  /** Inscrit dans la base. */
  | 'ok'
  /** Base non configurée ou injoignable : utiliser le secours Netlify. */
  | 'unavailable'
  /** La liste est complète (`waitlist_full`). */
  | 'full'
  /** Adresse, consentement ou source refusés (`invalid_email`, `consent_required`…). */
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

const INVALID = new Set([
  'consent_required',
  'invalid_email',
  'invalid_source',
  'invalid_notice_version',
]);

/** Traduit la réponse de l'Edge Function en résultat simple (fonction pure, testée). */
export function interpretWaitlistResponse(status: number, body: unknown): RemoteWaitlistResult {
  if (status >= 200 && status < 300) return 'ok';
  const error = body && typeof body === 'object' ? (body as { error?: unknown }).error : undefined;
  if (error === 'waitlist_full') return 'full';
  if (typeof error === 'string' && INVALID.has(error)) return 'invalid';
  return 'unavailable';
}

export async function joinWaitlistRemote(
  input: { email: string; studyInterest: boolean },
  env: Env = waitlistEnv(),
  doFetch: typeof fetch = fetch,
): Promise<RemoteWaitlistResult> {
  if (!env.url || !env.key) return 'unavailable';
  try {
    const r = await doFetch(`${env.url}/functions/v1/waitlist`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: env.key,
        Authorization: `Bearer ${env.key}`,
      },
      body: JSON.stringify({
        action: 'join',
        email: input.email,
        consent: true,
        source: 'landing',
        studyInterest: input.studyInterest,
        noticeVersion: 'notice-v2',
      }),
    });
    const body: unknown = await r.json().catch(() => null);
    return interpretWaitlistResponse(r.status, body);
  } catch {
    return 'unavailable';
  }
}
