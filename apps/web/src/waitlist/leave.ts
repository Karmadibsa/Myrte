const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Le lien des e-mails de la liste d'attente porte le jeton dans le fragment
 * (`/liste-attente/quitter#token=<uuid>`) : il n'est jamais envoyé au serveur ni dans un en-tête Referer.
 * Renvoie le jeton s'il a la forme d'un UUID, sinon null.
 */
export function readLeaveToken(hash: string): string | null {
  const params = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
  const token = params.get('token')?.trim() ?? '';
  return UUID.test(token) ? token.toLowerCase() : null;
}

export type LeaveOutcome = 'left' | 'invalid' | 'unavailable';

type FunctionsClient = {
  functions: {
    invoke: (
      name: string,
      options: { body: Record<string, unknown> },
    ) => Promise<{ data: unknown; error: unknown }>;
  };
};

/** Appelle la fonction `waitlist` (action `leave`). Quitter deux fois donne le même résultat. */
export async function leaveWaitlist(client: FunctionsClient, token: string): Promise<LeaveOutcome> {
  try {
    const { data, error } = await client.functions.invoke('waitlist', {
      body: { action: 'leave', token },
    });
    if (
      !error &&
      typeof data === 'object' &&
      data !== null &&
      (data as { ok?: unknown }).ok === true
    ) {
      return 'left';
    }
    const context = (error as { context?: { status?: number } } | null)?.context;
    return context?.status === 400 ? 'invalid' : 'unavailable';
  } catch {
    return 'unavailable';
  }
}
