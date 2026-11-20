import { describe, expect, it } from 'vitest';
import { requireOwnWeeklyReviews } from './weekly-reviews-read';

const owner = 'synthetic-account-A';
const row = {
  id: 'synthetic-review',
  user_id: owner,
  week_start: '2026-10-12',
  updated_at: '2026-10-16T18:00:00Z',
  helped_or_complicated_text: 'Déplacements professionnels',
  wants_change: 'unsure',
};

describe('verified weekly review list', () => {
  it('accepts genuinely empty and owner-scoped server lists', () => {
    expect(requireOwnWeeklyReviews([], owner)).toEqual([]);
    expect(requireOwnWeeklyReviews([row], owner)).toEqual([row]);
  });

  it('refuses null or malformed RPC/select results instead of unlocking an overwrite', () => {
    for (const input of [null, undefined, {}, false, '', [null], [{}]]) {
      expect(() => requireOwnWeeklyReviews(input, owner)).toThrow(
        'weekly_reviews_read_unconfirmed',
      );
    }
  });

  it('refuses a row owned by another account even if RLS is misconfigured', () => {
    expect(() =>
      requireOwnWeeklyReviews([{ ...row, user_id: 'synthetic-account-B' }], owner),
    ).toThrow('weekly_reviews_read_unconfirmed');
    expect(() => requireOwnWeeklyReviews([row], '')).toThrow('weekly_reviews_read_unconfirmed');
  });

  it('rejects duplicate weekly receipts or incompatible review forms', () => {
    expect(() => requireOwnWeeklyReviews([row, row], owner)).toThrow(
      'weekly_reviews_read_unconfirmed',
    );
    expect(() => requireOwnWeeklyReviews([row, { ...row, id: 'different-id' }], owner)).toThrow(
      'weekly_reviews_read_unconfirmed',
    );
    expect(() => requireOwnWeeklyReviews([{ ...row, wants_change: 'maybe' }], owner)).toThrow(
      'weekly_reviews_read_unconfirmed',
    );
    expect(() =>
      requireOwnWeeklyReviews([{ ...row, helped_or_complicated_text: undefined }], owner),
    ).toThrow('weekly_reviews_read_unconfirmed');
  });
});
