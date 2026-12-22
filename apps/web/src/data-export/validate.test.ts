import { describe, expect, it } from 'vitest';
import { isValidPersonalExport } from './validate';

const accountId = '11111111-1111-4111-8111-111111111111';
const valid = {
  export_version: 'myrte-user-export-v5',
  generated_at: '2026-10-15T14:00:00.000Z',
  profile: { user_id: accountId, display_name: 'Test' },
  practice_profile: { user_id: accountId, current_situation: 'starting' },
  practice_profile_changes: [],
  activity_preferences: [],
  sessions: [],
  session_planning_events: [],
  weekly_reviews: [],
  weekly_adjustments: [],
  trends: [],
  goals: [],
  goal_entries: [],
  custom_tags: [],
  routine_slots: [],
  routine_events: [],
  routine_slot_details: [],
  session_details: [],
  weekly_contracts: [],
  feedback_reports: [],
  session_result_reasons: [],
  planning_event_reasons: [],
  session_adaptations: [],
  session_feelings: [],
  trend_evidence: [],
  friendships: [],
  close_friend_flags: [],
  blocked_users: [],
  sharing_presets: [],
  sharing_person_overrides: [],
  session_sharing_overrides: [],
  encouragements: [],
  support_requests_sent: [],
  support_requests_received: [],
  notification_preferences: [],
  notification_person_preferences: [],
  study: null,
};

describe('personal server export validation', () => {
  it('accepts an empty but complete own-account v5 export', () => {
    expect(isValidPersonalExport(valid, accountId)).toBe(true);
  });

  it('does not download null, malformed or unsupported RPC responses', () => {
    const invalid: unknown[] = [
      null,
      undefined,
      {},
      [],
      'null',
      { ...valid, export_version: 'myrte-user-export-v4' },
      { ...valid, profile: null },
      { ...valid, profile: [] },
      { ...valid, generated_at: 'not-a-date' },
      { ...valid, weekly_reviews: null },
      { ...valid, blocked_users: undefined },
    ];
    for (const payload of invalid) {
      expect(isValidPersonalExport(payload, accountId)).toBe(false);
    }
  });

  it('rejects a mixed-account practice profile or direct-owned record before download', () => {
    expect(
      isValidPersonalExport(
        {
          ...valid,
          practice_profile: { user_id: 'foreign-user', current_situation: 'stable' },
        },
        accountId,
      ),
    ).toBe(false);
    for (const key of [
      'practice_profile_changes',
      'activity_preferences',
      'sessions',
      'session_planning_events',
      'weekly_reviews',
      'weekly_adjustments',
      'trends',
    ]) {
      expect(
        isValidPersonalExport(
          {
            ...valid,
            [key]: [{ user_id: 'foreign-user', id: 'synthetic' }],
          },
          accountId,
        ),
      ).toBe(false);
      expect(
        isValidPersonalExport(
          {
            ...valid,
            [key]: [{ user_id: accountId, id: 'synthetic' }],
          },
          accountId,
        ),
      ).toBe(true);
    }
  });

  it('does not mistake absent required account collections for an empty list', () => {
    for (const key of [
      'practice_profile_changes',
      'activity_preferences',
      'session_planning_events',
      'weekly_adjustments',
    ]) {
      expect(isValidPersonalExport({ ...valid, [key]: null }, accountId)).toBe(false);
    }
  });

  it('refuses to silently omit any v5 collection, even when empty', () => {
    const keys = [
      'session_result_reasons',
      'planning_event_reasons',
      'session_adaptations',
      'session_feelings',
      'trend_evidence',
      'close_friend_flags',
      'sharing_presets',
      'sharing_person_overrides',
      'session_sharing_overrides',
      'encouragements',
      'support_requests_sent',
      'support_requests_received',
      'notification_preferences',
      'notification_person_preferences',
    ];
    for (const key of keys) {
      expect(isValidPersonalExport({ ...valid, [key]: undefined }, accountId)).toBe(false);
      expect(isValidPersonalExport({ ...valid, [key]: [] }, accountId)).toBe(true);
    }
  });

  it('accepts absent study enrollment but refuses an incomplete study section', () => {
    expect(isValidPersonalExport({ ...valid, study: null }, accountId)).toBe(true);
    expect(
      isValidPersonalExport(
        {
          ...valid,
          study: { participant: { study_version: 'synthetic' } },
        },
        accountId,
      ),
    ).toBe(false);
    expect(
      isValidPersonalExport(
        {
          ...valid,
          study: { participant: {}, actions: [] },
        },
        accountId,
      ),
    ).toBe(true);
  });

  it('refuses export for a different account even if the RPC returned HTTP 200', () => {
    expect(isValidPersonalExport(valid, '22222222-2222-4222-8222-222222222222')).toBe(false);
    expect(isValidPersonalExport(valid, '')).toBe(false);
  });
});
