/**
 * The server is the authority for personal data. Never download a malformed
 * successful RPC result (including null) and tell the person it succeeded.
 * This guard checks only the stable transport envelope, not every research
 * or session field (those are owned by database migrations).
 */
export function isValidPersonalExport(
  value: unknown,
  expectedUserId: string,
): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const payload = value as Record<string, unknown>;
  if (payload.export_version !== 'myrte-user-export-v5') return false;
  if (
    typeof payload.generated_at !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T/.test(payload.generated_at) ||
    !Number.isFinite(Date.parse(payload.generated_at))
  )
    return false;
  if (!payload.profile || typeof payload.profile !== 'object' || Array.isArray(payload.profile))
    return false;
  if (!expectedUserId || (payload.profile as Record<string, unknown>).user_id !== expectedUserId)
    return false;
  if (
    !payload.practice_profile ||
    typeof payload.practice_profile !== 'object' ||
    Array.isArray(payload.practice_profile) ||
    (payload.practice_profile as Record<string, unknown>).user_id !== expectedUserId
  ) {
    return false;
  }
  // The v5 SQL export includes full rows for owner-bound collections.
  // A server bug, stale session or unexpected envelope must not publish
  // another user's personal records in a downloadable archive.
  const ownedCollections = [
    'practice_profile_changes',
    'activity_preferences',
    'sessions',
    'session_planning_events',
    'weekly_reviews',
    'weekly_adjustments',
    'trends',
    'goals',
    'goal_entries',
    'custom_tags',
    'feedback_reports',
    'routine_slots',
    'routine_events',
    'routine_slot_details',
    'session_details',
    'weekly_contracts',
  ] as const;
  for (const key of ownedCollections) {
    const rows = payload[key];
    if (
      !Array.isArray(rows) ||
      !rows.every(
        (row: unknown) =>
          Boolean(row) &&
          typeof row === 'object' &&
          !Array.isArray(row) &&
          (row as Record<string, unknown>).user_id === expectedUserId,
      )
    ) {
      return false;
    }
  }
  // This is the complete set of top-level array fields in SQL export v5
  // (0105_v2_exports.sql, completed by 0129, 0143 and 0152). Omitted arrays are not equivalent
  // to genuine empty arrays: we would otherwise offer a partial backup as
  // a complete personal export.
  const allCollections = [
    ...ownedCollections,
    'session_result_reasons',
    'planning_event_reasons',
    'session_adaptations',
    'session_feelings',
    'trend_evidence',
    'friendships',
    'close_friend_flags',
    'blocked_users',
    'sharing_presets',
    'sharing_person_overrides',
    'session_sharing_overrides',
    'encouragements',
    'support_requests_sent',
    'support_requests_received',
    'notification_preferences',
    'notification_person_preferences',
  ] as const;
  // Social peer records have deliberately minimized fields and MUST NOT
  // be rejected simply because they do not expose a source user_id.
  for (const key of allCollections) {
    if (!Array.isArray(payload[key])) return false;
  }
  const study = payload.study;
  if (
    study !== null &&
    (!study ||
      typeof study !== 'object' ||
      Array.isArray(study) ||
      !Array.isArray((study as Record<string, unknown>).actions))
  ) {
    return false;
  }
  return true;
}
