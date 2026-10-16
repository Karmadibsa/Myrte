import { describe, expect, it } from 'vitest';
import {
  confirmedQuietHours, notificationCategories, requireNotificationPreferences,
} from './preferences-read';

const row = {
  category: 'session_reminder',
  enabled: true,
  quiet_hours_start: null,
  quiet_hours_end: null,
};

describe('notification preferences read envelope', () => {
  it('accepts verified absence and correctly shaped category rows', () => {
    expect(requireNotificationPreferences([])).toEqual([]);
    expect(requireNotificationPreferences([row])).toEqual([row]);
    expect(requireNotificationPreferences([{
      ...row, quiet_hours_start: '22:00:00', quiet_hours_end: '08:00:00',
    }])).toHaveLength(1);
  });

  it('rejects missing, duplicate, unknown or malformed RPC results', () => {
    for (const invalid of [null, undefined, {}, [row, row],
      [{ ...row, enabled: null }], [{ ...row, category: 'new-category' }],
      [{ ...row, quiet_hours_start: '22:00' }],
      [{ ...row, quiet_hours_start: '26:00', quiet_hours_end: '08:00' }],
      [{ ...row, quiet_hours_start: '22:00', quiet_hours_end: null }]]) {
      expect(() => requireNotificationPreferences(invalid))
        .toThrow('notification_preferences_unconfirmed');
    }
  });

  it('only confirms quiet hours with an exact complete category projection', () => {
    const all = notificationCategories.map(category => ({
      ...row, category, quiet_hours_start: '22:00:00',
      quiet_hours_end: '08:00:00',
    }));
    expect(confirmedQuietHours(all, '22:00', '08:00')).toBe(true);
    expect(confirmedQuietHours(all.slice(1), '22:00', '08:00')).toBe(false);
    expect(confirmedQuietHours(all, '21:00', '08:00')).toBe(false);
    expect(confirmedQuietHours(all, null, null)).toBe(false);
    expect(confirmedQuietHours(all.map(x => ({
      ...x, quiet_hours_start: null, quiet_hours_end: null,
    })), null, null)).toBe(true);
  });
});
