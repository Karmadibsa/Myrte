/**
 * Invitations are 64 lowercase hexadecimal characters created server-side.
 * Never send a malformed/oversized value to the RPC. The server repeats this
 * validation because browser-side checks can always be bypassed.
 */
export function normalizeFriendInviteToken(input: unknown): string | null {
  if (typeof input !== 'string' || input.length > 256) return null;
  const value = input.trim();
  return /^[0-9a-f]{64}$/.test(value) ? value : null;
}

/** Identifiant exact porté par un code QR (`#ami=`). Il préremplit le champ, sans rien envoyer. */
export function normalizeFriendHandle(input: unknown): string | null {
  if (typeof input !== 'string' || input.length > 64) return null;
  const value = input.trim();
  return /^[A-Za-z0-9_-]{3,30}$/.test(value) ? value : null;
}
