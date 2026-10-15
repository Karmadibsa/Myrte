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
    || !/^\\d{4}-\\d{2}-\\d{2}T/.test(payload.generated_at)
    || !Number.isFinite(Date.parse(payload.generated_at))) return false;
  if (!payload.profile || typeof payload.profile !== 'object' || Array.isArray(payload.profile)) return false;
  if (!expectedUserId || (payload.profile as Record<string, unknown>).user_id !== expectedUserId) return false;
  if (!payload.practice_profile || typeof payload.practice_profile !== 'object'
    || Array.isArray(payload.practice_profile)) return false;
  // Essential collections must be present even when the user has zero rows.
  for (const key of ['sessions', 'weekly_reviews', 'trends', 'friendships', 'blocked_users']) {
    if (!Array.isArray(payload[key])) return false;
  }
  return true;
}
