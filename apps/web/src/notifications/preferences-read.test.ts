import { describe, expect, it } from 'vitest';
import {
  confirmedQuietHours,
  notificationCategories,
  requireNotificationPreferences,
  summarizeNotificationQuietHours,
  validQuietHoursWindow,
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
    expect(
      requireNotificationPreferences([
        {
          ...row,
          quiet_hours_start: '22:00:00',
          quiet_hours_end: '08:00:00',
        },
      ]),
    ).toHaveLength(1);
  });

  it('rejects missing, duplicate, unknown or malformed RPC results', () => {
    for (const invalid of [
      null,
      undefined,
      {},
      [row, row],
      [{ ...row, enabled: null }],
      [{ ...row, category: 'new-category' }],
      [{ ...row, quiet_hours_start: '22:00' }],
      [{ ...row, quiet_hours_start: '26:00', quiet_hours_end: '08:00' }],
      [{ ...row, quiet_hours_start: '22:00', quiet_hours_end: null }],
    ]) {
      expect(() => requireNotificationPreferences(invalid)).toThrow(
        'notification_preferences_unconfirmed',
      );
    }
  });

  it('only confirms quiet hours with an exact complete category projection', () => {
    const all = notificationCategories.map((category) => ({
      ...row,
      category,
      quiet_hours_start: '22:00:00',
      quiet_hours_end: '08:00:00',
    }));
    expect(confirmedQuietHours(all, '22:00', '08:00')).toBe(true);
    expect(confirmedQuietHours(all.slice(1), '22:00', '08:00')).toBe(false);
    expect(confirmedQuietHours(all, '21:00', '08:00')).toBe(false);
    expect(confirmedQuietHours(all, null, null)).toBe(false);
    expect(
      confirmedQuietHours(
        all.map((x) => ({
          ...x,
          quiet_hours_start: null,
          quiet_hours_end: null,
        })),
        null,
        null,
      ),
    ).toBe(true);
  });
});

describe('global quiet-hours clarity for partially migrated preferences', () => {
  const allCategories = notificationCategories.map((category) => ({
    ...row,
    category,
  }));
  const windowed = allCategories.map((r) => ({
    ...r,
    quiet_hours_start: '22:00:00',
    quiet_hours_end: '08:00:00',
  }));

  it('reports globally disabled when no stored category has a window', () => {
    expect(summarizeNotificationQuietHours([])).toEqual({
      enabled: false,
      inconsistent: false,
      start: null,
      end: null,
    });
    expect(summarizeNotificationQuietHours(allCategories)).toEqual({
      enabled: false,
      inconsistent: false,
      start: null,
      end: null,
    });
  });

  it('only calls the global window consistent when all categories agree', () => {
    expect(summarizeNotificationQuietHours(windowed)).toEqual({
      enabled: true,
      inconsistent: false,
      start: '22:00',
      end: '08:00',
    });
  });

  it('exposes mixed legacy windows rather than implying all categories are protected', () => {
    expect(summarizeNotificationQuietHours(windowed.slice(0, 1)).inconsistent).toBe(true);
    expect(
      summarizeNotificationQuietHours([...windowed.slice(0, 4), ...allCategories.slice(4)])
        .inconsistent,
    ).toBe(true);
    expect(
      summarizeNotificationQuietHours([
        ...windowed.slice(0, 4),
        ...windowed.slice(4).map((r) => ({ ...r, quiet_hours_start: '23:00:00' })),
      ]).inconsistent,
    ).toBe(true);
  });
});

describe('silence-window client preflight matches the SQL contract', () => {
  it('accepts disabled and legitimate overnight or daytime windows', () => {
    expect(validQuietHoursWindow(null, null)).toBe(true);
    expect(validQuietHoursWindow('22:00', '08:00')).toBe(true);
    expect(validQuietHoursWindow('13:00', '14:00')).toBe(true);
    expect(validQuietHoursWindow('22:00:00', '08:00:00')).toBe(true);
  });
  it('rejects partial, identical or impossible windows before RPC', () => {
    expect(validQuietHoursWindow(null, '08:00')).toBe(false);
    expect(validQuietHoursWindow('22:00', null)).toBe(false);
    expect(validQuietHoursWindow('22:00', '22:00')).toBe(false);
    expect(validQuietHoursWindow('22:00:00', '22:00')).toBe(false);
    expect(validQuietHoursWindow('24:30', '08:00')).toBe(false);
    expect(validQuietHoursWindow('22:00', '')).toBe(false);
  });
});
