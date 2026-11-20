/**
 * Boundaries for sensitive admin responses. Access tokens are compared only
 * in memory, never put in React keys, browser storage, logs or downloaded data.
 * The identity check complements (never replaces) the AAL2 + role/RLS checks.
 */
export type AdminRequestScope = {
  userId: string;
  accessToken: string;
};

export type AdminSessionIdentity =
  | {
      access_token?: string;
      user?: { id?: string };
    }
  | null
  | undefined;

export function isCurrentAdminRequestScope(
  scope: AdminRequestScope,
  session: AdminSessionIdentity,
): boolean {
  return Boolean(
    scope.userId &&
    scope.accessToken &&
    session &&
    session.user?.id === scope.userId &&
    session.access_token === scope.accessToken,
  );
}

/**
 * Check both the current React-auth snapshot and a freshly read Auth result.
 * A response resolved after logout or token replacement must not trigger a
 * download or a success notification even if the RPC itself succeeded.
 */
export function mayConsumeSensitiveAdminResult(
  scope: AdminRequestScope,
  liveSession: AdminSessionIdentity,
  refreshedSession: AdminSessionIdentity,
  mounted: boolean,
): boolean {
  return (
    mounted &&
    isCurrentAdminRequestScope(scope, liveSession) &&
    isCurrentAdminRequestScope(scope, refreshedSession)
  );
}
