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
  const forAudience = rows.find(
    (row) => row.audience === audience && row.permission_key === permissionKey,
  );
  if (forAudience) return forAudience.allowed;
  if (audience === 'close_friend') return resolvedSharingPermission(rows, 'friend', permissionKey);
  return false;
}

const knownPermissions = new Set<SharingPermissionKey>([
  'completed_activity',
  'activity_type',
  'result_status',
  'planned_activity',
  'planned_day',
  'planned_exact_time',
  'duration_distance',
  'moved_cancelled',
  'goal_text',
  'feeling',
  'reasons',
]);

/** A transport success without rows is not proof of default privacy values. */
export function requireSharingPresets(data: unknown): SharingPreset[] {
  if (!Array.isArray(data) || data.length > knownPermissions.size * 2) {
    throw new Error('sharing_presets_unconfirmed');
  }
  const seen = new Set<string>();
  return data.map((value: unknown) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('sharing_presets_unconfirmed');
    }
    const row = value as Record<string, unknown>;
    const audience = row.audience;
    const permissionKey = row.permission_key;
    if (
      (audience !== 'friend' && audience !== 'close_friend') ||
      typeof permissionKey !== 'string' ||
      !knownPermissions.has(permissionKey as SharingPermissionKey) ||
      typeof row.allowed !== 'boolean' ||
      seen.has(audience + ':' + permissionKey)
    ) {
      throw new Error('sharing_presets_unconfirmed');
    }
    seen.add(audience + ':' + permissionKey);
    return {
      audience,
      permission_key: permissionKey as SharingPermissionKey,
      allowed: row.allowed,
    };
  });
}

/** Phrase de synthèse : ce que voit effectivement chaque public, en langage courant. */
export function summarizeSharing(
  rows: SharingPreset[],
  labels: ReadonlyArray<{ key: SharingPermissionKey; label: string }>,
): { friend: string; closeFriend: string } {
  const list = (audience: SharingAudience) => {
    const allowed = labels
      .filter((item) => resolvedSharingPermission(rows, audience, item.key))
      .map((item) => item.label.toLowerCase());
    return allowed.length === 0 ? 'rien pour le moment' : allowed.join(', ');
  };
  return { friend: list('friend'), closeFriend: list('close_friend') };
}
