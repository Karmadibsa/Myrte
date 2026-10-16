import type { SharingAudience, SharingPermissionKey } from '@myrte/database';

export type SharingPreset = {
  audience: SharingAudience;
  permission_key: SharingPermissionKey;
  allowed: boolean;
};

/**
 * The backend resolves a close-friend-specific preset first, falling back to
 * the friend preset only if no close-friend row exists. False is explicit.
 */
export function resolvedSharingPermission(
  rows: readonly SharingPreset[],
  audience: SharingAudience,
  permissionKey: SharingPermissionKey,
): boolean {
  const forAudience = rows.find(row =>
    row.audience === audience && row.permission_key === permissionKey);
  if (forAudience) return forAudience.allowed;
  if (audience === 'close_friend') return resolvedSharingPermission(rows, 'friend', permissionKey);
  return false;
}
