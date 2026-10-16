import type { NotificationCategory } from '@myrte/database';

export type VerifiedNotificationPreference = {
  category: NotificationCategory;
  enabled: boolean;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
};
export const notificationCategories: NotificationCategory[] = [
  'session_reminder', 'weekly_review_reminder', 'encouragement_received',
  'support_request_received', 'friendship_action',
];
const known = new Set(notificationCategories);
const time = (value: unknown): value is string =>
  typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value);

/** An unreadable RPC list is not an empty set of preferences. */
export function requireNotificationPreferences(data: unknown): VerifiedNotificationPreference[] {
  if (!Array.isArray(data) || data.length > notificationCategories.length) {
    throw new Error('notification_preferences_unconfirmed');
  }
  const seen = new Set<string>();
  return data.map((candidate: unknown) => {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      throw new Error('notification_preferences_unconfirmed');
    }
    const row = candidate as Record<string, unknown>;
    if (typeof row.category !== 'string'
      || !known.has(row.category as NotificationCategory)
      || seen.has(row.category)
      || typeof row.enabled !== 'boolean'
      || !(row.quiet_hours_start === null || time(row.quiet_hours_start))
      || !(row.quiet_hours_end === null || time(row.quiet_hours_end))
      || (row.quiet_hours_start === null) !== (row.quiet_hours_end === null)) {
      throw new Error('notification_preferences_unconfirmed');
    }
    seen.add(row.category);
    return {
      category: row.category as NotificationCategory,
      enabled: row.enabled,
      quiet_hours_start: row.quiet_hours_start as string | null,
      quiet_hours_end: row.quiet_hours_end as string | null,
    };
  });
}

export function confirmedQuietHours(
  rows: readonly VerifiedNotificationPreference[],
  start: string | null,
  end: string | null,
): boolean {
  if (rows.length !== notificationCategories.length
    || (start === null) !== (end === null)) return false;
  return rows.every(row =>
    (row.quiet_hours_start?.slice(0, 5) ?? null) === start
    && (row.quiet_hours_end?.slice(0, 5) ?? null) === end);
}
