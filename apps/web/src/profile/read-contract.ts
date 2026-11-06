import type { ProfileSettingsInput } from '@myrte/database';

export type MyrteProfile = {
  user_id: string;
  display_name: string;
  social_handle: string | null;
  timezone: string;
  review_day_of_week: number | null;
  review_time_local: string | null;
};
export type MyrtePracticeProfile = {
  user_id: string;
  current_situation: 'starting' | 'restarting' | 'irregular' | 'stable' | 'other';
  why_text: string | null;
  goal_text: string | null;
  realistic_min_sessions_per_week: number;
  normal_sessions_per_week: number;
};
export type MyrtePracticeChange = {
  id: string;
  field_name: string;
  old_value: unknown;
  new_value: unknown;
  source: string;
  changed_at: string;
};

const situation = new Set(['starting', 'restarting', 'irregular', 'stable', 'other']);
const obj = (x: unknown): x is Record<string, unknown> =>
  Boolean(x) && typeof x === 'object' && !Array.isArray(x);
const textOrNull = (x: unknown): x is string | null => x === null || typeof x === 'string';
const validLocalTime = (x: unknown): boolean =>
  x === null || (typeof x === 'string' && /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(x));

export function requireOwnProfile(data: unknown, owner: string): MyrteProfile {
  if (
    !obj(data) ||
    !owner ||
    data.user_id !== owner ||
    typeof data.display_name !== 'string' ||
    !data.display_name.trim() ||
    !textOrNull(data.social_handle) ||
    typeof data.timezone !== 'string' ||
    !data.timezone ||
    !(
      data.review_day_of_week === null ||
      (typeof data.review_day_of_week === 'number' &&
        Number.isInteger(data.review_day_of_week) &&
        data.review_day_of_week >= 1 &&
        data.review_day_of_week <= 7)
    ) ||
    !validLocalTime(data.review_time_local)
  ) {
    throw new Error('profile_read_unconfirmed');
  }
  return data as unknown as MyrteProfile;
}

export function requireOwnPracticeProfile(data: unknown, owner: string): MyrtePracticeProfile {
  if (
    !obj(data) ||
    !owner ||
    data.user_id !== owner ||
    !situation.has(String(data.current_situation)) ||
    !textOrNull(data.why_text) ||
    !textOrNull(data.goal_text) ||
    typeof data.realistic_min_sessions_per_week !== 'number' ||
    typeof data.normal_sessions_per_week !== 'number' ||
    !Number.isInteger(data.realistic_min_sessions_per_week) ||
    !Number.isInteger(data.normal_sessions_per_week) ||
    data.realistic_min_sessions_per_week < 0 ||
    data.realistic_min_sessions_per_week > 21 ||
    data.normal_sessions_per_week < 0 ||
    data.normal_sessions_per_week > 21 ||
    data.realistic_min_sessions_per_week > data.normal_sessions_per_week
  ) {
    throw new Error('practice_profile_read_unconfirmed');
  }
  return data as unknown as MyrtePracticeProfile;
}

export function requirePracticeChanges(data: unknown): MyrtePracticeChange[] {
  if (!Array.isArray(data) || data.length > 25) throw new Error('profile_changes_unconfirmed');
  const seen = new Set<string>();
  return data.map((value: unknown) => {
    if (
      !obj(value) ||
      typeof value.id !== 'string' ||
      !value.id ||
      seen.has(value.id) ||
      typeof value.field_name !== 'string' ||
      !value.field_name ||
      typeof value.source !== 'string' ||
      typeof value.changed_at !== 'string' ||
      !Number.isFinite(Date.parse(value.changed_at))
    ) {
      throw new Error('profile_changes_unconfirmed');
    }
    seen.add(value.id);
    return value as unknown as MyrtePracticeChange;
  });
}

export function confirmedProfileSettings(
  input: ProfileSettingsInput,
  profile: MyrteProfile,
  practice: MyrtePracticeProfile,
): boolean {
  return (
    profile.display_name === input.displayName.trim() &&
    // SQL update_profile_settings stores trim(handle), without lowercasing.
    // A casing difference must not manufacture a false save failure.
    profile.social_handle === (input.socialHandle?.trim() || null) &&
    profile.timezone === input.timezone &&
    profile.review_day_of_week === (input.reviewDayOfWeek ?? null) &&
    (profile.review_time_local?.slice(0, 5) ?? null) === (input.reviewTimeLocal ?? null) &&
    practice.current_situation === input.currentSituation &&
    practice.why_text === (input.whyText?.trim() || null) &&
    practice.goal_text === (input.goalText?.trim() || null) &&
    practice.realistic_min_sessions_per_week === input.realisticMinSessionsPerWeek &&
    practice.normal_sessions_per_week === input.normalSessionsPerWeek
  );
}
