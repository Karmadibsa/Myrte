/**
 * The server is the authority for personal data. Never download a malformed
 * successful RPC result (including null) and tell the person it succeeded.
 * This guard checks only the stable transport envelope, not every research
 * or session field (those are owned by database migrations).
 */
export function isValidPersonalExport(value: unknown, expectedUserId: string): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const payload = value as Record<string, unknown>;
  if (payload.export_version !== 'myrte-user-export-v4') return false;
  if (typeof payload.generated_at !== 'string'
    || !/^\d{4}-\d{2}-\d{2}T/.test(payload.generated_at)
    || !Number.isFinite(Date.parse(payload.generated_at))) return false;
  if (!payload.profile || typeof payload.profile !== 'object' || Array.isArray(payload.profile)) return false;
  if (!expectedUserId || (payload.profile as Record<string, unknown>).user_id !== expectedUserId) return false;
  if (!payload.practice_profile || typeof payload.practice_profile !== 'object'
    || Array.isArray(payload.practice_profile)
    || (payload.practice_profile as Record<string, unknown>).user_id !== expectedUserId) {
    return false;
  }
  // The v4 SQL export includes full rows for owner-bound collections.
  // A server bug, stale session or unexpected envelope must not publish
  // another user's personal records in a downloadable archive.
  const ownedCollections = [
    'practice_profile_changes', 'activity_preferences', 'sessions',
    'session_planning_events', 'weekly_reviews', 'weekly_adjustments', 'trends',
  ] as const;
  for (const key of ownedCollections) {
    const rows = payload[key];
    if (!Array.isArray(rows) || !rows.every((row: unknown) =>
      Boolean(row) && typeof row === 'object' && !Array.isArray(row)
      && (row as Record<string, unknown>).user_id === expectedUserId)) {
      return false;
    }
  }
  // Social peer records have deliberately minimized fields and MUST NOT
  // be rejected simply because they do not expose their source's user_id.
  for (const key of ['friendships', 'blocked_users']) {
    if (!Array.isArray(payload[key])) return false;
  }
  return true;
}
