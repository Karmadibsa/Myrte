/**
 * Read-only private data must be tied to the exact account and session that
 * fetched it, plus the current reload attempt. React renders before effect
 * cleanup, so enforce the boundary synchronously during rendering.
 */
export type PrivateReadState<T> = {
  ownerId: string | null;
  authSession: object | null;
  attempt: number;
  phase: 'loading' | 'ready' | 'error';
  data: T | null;
  error: string | null;
};

export function visiblePrivateRead<T>(
  stored: PrivateReadState<T>,
  ownerId: string | null,
  authSession: object | null,
  attempt: number,
): PrivateReadState<T> {
  if (
    !ownerId ||
    !authSession ||
    stored.ownerId !== ownerId ||
    stored.authSession !== authSession ||
    stored.attempt !== attempt
  ) {
    return {
      ownerId,
      authSession,
      attempt,
      phase: 'loading',
      data: null,
      error: null,
    };
  }
  if (stored.phase !== 'ready') {
    return { ...stored, data: null };
  }
  return stored;
}

/** An absent transport envelope is not evidence that the history is empty. */
export function requirePrivateRows<T>(data: unknown): T[] {
  if (!Array.isArray(data)) throw new Error('private_read_unconfirmed');
  return data as T[];
}

export type PrivateSessionScope = {
  ownerId: string;
  accessToken: string;
};

export function isCurrentPrivateSession(
  scope: PrivateSessionScope,
  session: { access_token?: string; user?: { id?: string } } | null | undefined,
): boolean {
  return Boolean(
    scope.ownerId &&
    scope.accessToken &&
    session &&
    session.user?.id === scope.ownerId &&
    session.access_token === scope.accessToken,
  );
}
