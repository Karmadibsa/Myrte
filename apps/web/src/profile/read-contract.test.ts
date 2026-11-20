import { describe, expect, it } from 'vitest';
import type { ProfileSettingsInput } from '@myrte/database';
import {
  confirmedProfileSettings,
  requireOwnPracticeProfile,
  requireOwnProfile,
  requirePracticeChanges,
} from './read-contract';

const owner = '11111111-1111-4111-8111-111111111111';
const profile = {
  user_id: owner,
  display_name: 'Alex',
  social_handle: 'Alex-Dev',
  timezone: 'Europe/Paris',
  review_day_of_week: 7,
  review_time_local: '18:00:00',
};
const practice = {
  user_id: owner,
  current_situation: 'restarting' as const,
  why_text: 'Bouger librement',
  goal_text: 'Sortir de temps en temps',
  realistic_min_sessions_per_week: 1,
  normal_sessions_per_week: 2,
};
const input: ProfileSettingsInput = {
  displayName: 'Alex',
  socialHandle: 'Alex-Dev',
  timezone: 'Europe/Paris',
  reviewDayOfWeek: 7,
  reviewTimeLocal: '18:00',
  currentSituation: 'restarting',
  whyText: 'Bouger librement',
  goalText: 'Sortir de temps en temps',
  realisticMinSessionsPerWeek: 1,
  normalSessionsPerWeek: 2,
};

describe('private profile server projections', () => {
  it('accepts correct owner-scoped profile and practice data', () => {
    expect(requireOwnProfile(profile, owner)).toEqual(profile);
    expect(requireOwnPracticeProfile(practice, owner)).toEqual(practice);
    expect(confirmedProfileSettings(input, profile, practice)).toBe(true);
  });

  it('never treats absent or foreign profile as an empty but verified account', () => {
    for (const data of [
      null,
      undefined,
      {},
      { ...profile, user_id: 'another' },
      { ...profile, display_name: null },
      { ...profile, review_day_of_week: 8 },
      { ...profile, review_time_local: 'invalid' },
    ]) {
      expect(() => requireOwnProfile(data, owner)).toThrow('profile_read_unconfirmed');
    }
    for (const data of [
      null,
      {},
      { ...practice, user_id: 'another' },
      { ...practice, realistic_min_sessions_per_week: 4 },
      { ...practice, realistic_min_sessions_per_week: -1 },
      { ...practice, realistic_min_sessions_per_week: 22, normal_sessions_per_week: 22 },
      { ...practice, realistic_min_sessions_per_week: -2, normal_sessions_per_week: -1 },
      { ...practice, normal_sessions_per_week: -1, realistic_min_sessions_per_week: -1 },
      { ...practice, normal_sessions_per_week: 22 },
      { ...practice, normal_sessions_per_week: '2' },
    ]) {
      expect(() => requireOwnPracticeProfile(data, owner)).toThrow(
        'practice_profile_read_unconfirmed',
      );
    }
  });

  it('respects the SQL case-preserving handle normalization', () => {
    expect(confirmedProfileSettings(input, profile, practice)).toBe(true);
    expect(
      confirmedProfileSettings(
        input,
        {
          ...profile,
          social_handle: 'alex-dev',
        },
        practice,
      ),
    ).toBe(false);
    expect(
      confirmedProfileSettings(
        {
          ...input,
          socialHandle: '  Alex-Dev  ',
        },
        profile,
        practice,
      ),
    ).toBe(true);
  });

  it('only confirms the exact reread values after a profile update', () => {
    expect(confirmedProfileSettings(input, { ...profile, display_name: 'Another' }, practice)).toBe(
      false,
    );
    expect(confirmedProfileSettings(input, profile, { ...practice, goal_text: 'Changed' })).toBe(
      false,
    );
    expect(
      confirmedProfileSettings(input, { ...profile, review_day_of_week: null }, practice),
    ).toBe(false);
    expect(
      confirmedProfileSettings(input, profile, { ...practice, normal_sessions_per_week: 3 }),
    ).toBe(false);
  });

  it('rejects missing, duplicate or malformed practice change history rows', () => {
    const change = {
      id: '22222222-2222-4222-8222-222222222222',
      field_name: 'goal_text',
      old_value: null,
      new_value: 'Sortir',
      source: 'user',
      changed_at: '2026-10-16T19:00:00Z',
    };
    expect(requirePracticeChanges([])).toEqual([]);
    expect(requirePracticeChanges([change])).toEqual([change]);
    for (const data of [
      null,
      undefined,
      {},
      [change, change],
      [null],
      [{ ...change, changed_at: 'not-a-date' }],
      [{ ...change, field_name: null }],
    ]) {
      expect(() => requirePracticeChanges(data)).toThrow('profile_changes_unconfirmed');
    }
  });
});
