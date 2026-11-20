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
  return Boolean(
    userId && authSession && scope.userId === userId && scope.authSession === authSession,
  );
}

export function nextMfaPageScope(
  scope: MfaPageScope,
  userId: string | null,
  authSession: object | null,
): MfaPageScope {
  if (scope.userId === userId && scope.authSession === authSession) return scope;
  return { userId, authSession, revision: scope.revision + 1 };
}

/**
 * Used BEFORE destructive MFA factor cleanup or enrollment. In addition to the
 * account, verify the exact JWT session seen when the workflow started.
 * Do not call this after successful TOTP verification: upgrading AAL changes
 * the access token by design.
 */
export function isSameMfaPreparationSession(
  expectedUserId: string,
  expectedAccessToken: string,
  current: { user?: { id?: string }; access_token?: string } | null,
): boolean {
  return Boolean(
    expectedUserId &&
    expectedAccessToken &&
    current &&
    current.user?.id === expectedUserId &&
    current.access_token === expectedAccessToken,
  );
}
