/** Validated read-only projection for the activities preferences screen. */
export type OwnedActivity = {
  id: string;
  label: string;
  is_system: boolean;
  supports_duration: boolean;
  supports_distance: boolean;
  owner_user_id: string | null;
};
export type OwnedActivityPreference = { activity_type_id: string; sort_order: number };

const record = (x: unknown): x is Record<string, unknown> =>
  Boolean(x) && typeof x === 'object' && !Array.isArray(x);

export function requireActivitySettingsRows(data: unknown, ownerId: string): OwnedActivity[] {
  if (!ownerId || !Array.isArray(data) || data.length > 500) {
    throw new Error('activities_read_unconfirmed');
  }
  const seen = new Set<string>();
  return data.map((unknownRow: unknown) => {
    if (!record(unknownRow)) throw new Error('activities_read_unconfirmed');
    const row = unknownRow;
    if (
      typeof row.id !== 'string' ||
      !row.id ||
      seen.has(row.id) ||
      typeof row.label !== 'string' ||
      !row.label.trim() ||
      typeof row.is_system !== 'boolean' ||
      typeof row.supports_duration !== 'boolean' ||
      typeof row.supports_distance !== 'boolean' ||
      !(row.owner_user_id === null || typeof row.owner_user_id === 'string') ||
      (row.is_system && row.owner_user_id !== null) ||
      (!row.is_system && row.owner_user_id !== ownerId)
    ) {
      throw new Error('activities_read_unconfirmed');
    }
    seen.add(row.id);
    return {
      id: row.id,
      label: row.label,
      is_system: row.is_system,
      supports_duration: row.supports_duration,
      supports_distance: row.supports_distance,
      owner_user_id: row.owner_user_id,
    } as OwnedActivity;
  });
}

export function requireActivityPreferenceRows(data: unknown): OwnedActivityPreference[] {
  if (!Array.isArray(data) || data.length > 500) {
    throw new Error('activity_preferences_read_unconfirmed');
  }
  const seen = new Set<string>();
  return data.map((unknownRow: unknown) => {
    if (
      !record(unknownRow) ||
      typeof unknownRow.activity_type_id !== 'string' ||
      !unknownRow.activity_type_id ||
      seen.has(unknownRow.activity_type_id) ||
      typeof unknownRow.sort_order !== 'number' ||
      !Number.isInteger(unknownRow.sort_order) ||
      unknownRow.sort_order < 0
    ) {
      throw new Error('activity_preferences_read_unconfirmed');
    }
    seen.add(unknownRow.activity_type_id);
    return {
      activity_type_id: unknownRow.activity_type_id,
      sort_order: unknownRow.sort_order,
    };
  });
}

/** The creation RPC returns a single custom activity, not merely HTTP 200. */
export function confirmedNewCustomActivity(data: unknown, ownerId: string): string | null {
  if (
    !record(data) ||
    typeof data.id !== 'string' ||
    !data.id ||
    data.is_system !== false ||
    data.owner_user_id !== ownerId
  )
    return null;
  return data.id;
}
