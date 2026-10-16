import type { AdminRole } from '@myrte/database';

export type AdminGatePhase = 'loading' | 'allowed' | 'aal1' | 'forbidden' | 'error';

export type AdminGateResolution = {
  userId: string | null;
  phase: AdminGatePhase;
  roles: AdminRole[];
};

/**
 * A completed admin-role lookup only authorizes the *same* current account.
 * React renders before effect cleanup after a user switch, so never expose
 * the previously verified roles in that intermediate render.
 */
export function currentAdminGate(
  activeUserId: string,
  resolution: AdminGateResolution,
): AdminGateResolution {
  if (!activeUserId || resolution.userId !== activeUserId) {
    return { userId: activeUserId || null, phase: 'loading', roles: [] };
  }
  if (resolution.phase !== 'allowed' || resolution.roles.length === 0) {
    return {
      userId: activeUserId,
      phase: resolution.phase === 'allowed' ? 'forbidden' : resolution.phase,
      roles: [],
    };
  }
  return resolution;
}
