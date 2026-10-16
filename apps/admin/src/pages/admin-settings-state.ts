import type { AdminRole } from '@myrte/database';

export type AdminSettingsResolution = {
  userId: string | null;
  /** In-memory session reference, never serialised or displayed. */
  authSession: object | null;
  phase: 'loading' | 'ready' | 'error';
  aal: string | null;
  roles: AdminRole[];
  error: string | null;
};

/** Prevent the previously viewed account's AAL or roles flashing on a new session. */
export function currentAdminSettings(
  userId: string | null,
  session: object | null,
  resolution: AdminSettingsResolution,
): AdminSettingsResolution {
  if (!userId || !session
    || resolution.userId !== userId
    || resolution.authSession !== session) {
    return {
      userId,
      authSession: session,
      phase: 'loading',
      aal: null,
      roles: [],
      error: null,
    };
  }
  if (resolution.phase !== 'ready') {
    return { ...resolution, aal: null, roles: [] };
  }
  return resolution;
}
