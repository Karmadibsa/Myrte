/**
 * Opaque, in-memory identity for a Supabase Auth session object.
 *
 * Never place a JWT in a React key, URL, analytics event or log. Routing
 * components that own local private form state use this label to remount
 * synchronously when Auth supplies a different session reference, including
 * a token refresh for the same user.
 */
const sessionIds = new WeakMap<object, string>();
let nextId = 0;

export function authSessionInstanceKey(session: object | null | undefined): string {
  if (!session) return 'no-session';
  const existing = sessionIds.get(session);
  if (existing) return existing;
  const created = String(++nextId);
  sessionIds.set(session, created);
  return created;
}
