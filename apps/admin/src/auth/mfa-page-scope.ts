export type MfaPageScope = {
  userId: string | null;
  authSession: object | null;
  revision: number;
};

/**
 * Keys are opaque local counters, not access tokens or TOTP secrets.
 * A new session for the SAME user also invalidates the displayed QR code.
 */
export function isCurrentMfaPageScope(
  scope: MfaPageScope,
  userId: string | null,
  authSession: object | null,
): boolean {
  return Boolean(userId && authSession
    && scope.userId === userId
    && scope.authSession === authSession);
}

export function nextMfaPageScope(
  scope: MfaPageScope,
  userId: string | null,
  authSession: object | null,
): MfaPageScope {
  if (scope.userId === userId && scope.authSession === authSession) return scope;
  return { userId, authSession, revision: scope.revision + 1 };
}
