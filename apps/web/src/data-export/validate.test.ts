import { describe, expect, it } from 'vitest';
import { isValidPersonalExport } from './validate';

const accountId = '11111111-1111-4111-8111-111111111111';
const valid = {
  export_version: 'myrte-user-export-v4',
  generated_at: '2026-10-15T14:00:00.000Z',
  profile: { user_id: accountId, display_name: 'Test' },
  practice_profile: { current_situation: 'starting' },
  sessions: [],
  weekly_reviews: [],
  trends: [],
  friendships: [],
  blocked_users: [],
};

describe('personal server export validation', () => {
  it('accepts an empty but complete own-account v4 export', () => {
    expect(isValidPersonalExport(valid, accountId)).toBe(true);
  });

  it('does not download null, malformed or unsupported RPC responses', () => {
    const invalid: unknown[] = [
      null, undefined, {}, [], 'null',
      { ...valid, export_version: 'myrte-user-export-v3' },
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

  it('refuses export for a different account even if the RPC returned HTTP 200', () => {
    expect(isValidPersonalExport(valid, '22222222-2222-4222-8222-222222222222')).toBe(false);
    expect(isValidPersonalExport(valid, '')).toBe(false);
  });
});
