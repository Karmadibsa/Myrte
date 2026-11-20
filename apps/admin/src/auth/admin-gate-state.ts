import type { AdminRole } from '@myrte/database';

export type AdminGatePhase = 'loading' | 'allowed' | 'aal1' | 'forbidden' | 'error';

export type AdminGateResolution = {
  userId: string | null;
  /** Opaque reference only; never serialised or displayed. */
  authSession: object | null;
  phase: AdminGatePhase;
  roles: AdminRole[];
};

/**
 * A completed admin-role lookup only authorizes the *same* current account.
 * React renders before effect cleanup after a user switch, so never expose
 * the previously verified roles in that intermediate render, or reuse an AAL2
 * decision after the authenticated session object has changed.
 */
export function currentAdminGate(
  activeUserId: string,
  activeSession: object | null,
  resolution: AdminGateResolution,
): AdminGateResolution {
  if (
    !activeUserId ||
    !activeSession ||
    resolution.userId !== activeUserId ||
    resolution.authSession !== activeSession
  ) {
    return {
      userId: activeUserId || null,
      authSession: activeSession,
      phase: 'loading',
      roles: [],
    };
  }
  if (resolution.phase !== 'allowed' || resolution.roles.length === 0) {
    return {
      userId: activeUserId,
      authSession: activeSession,
      phase: resolution.phase === 'allowed' ? 'forbidden' : resolution.phase,
      roles: [],
    };
  }
  return resolution;
}
