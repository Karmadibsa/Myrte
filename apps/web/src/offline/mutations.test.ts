import { describe, expect, it } from 'vitest';
import { canMigrateLegacyWeeklyReview, isReplayAccountValid, mutationId } from './mutations';

const review = {
  weekStart: '2026-10-05',
  wantsChange: 'unsure' as const,
  helpedOrComplicatedText: '',
  expectedUpdatedAt: null,
  clientRequestId: 'd51e75d8-e8d1-4a61-9dd3-cda590ee15d5',
};

describe('offline weekly review identities', () => {
  it('keeps distinct users separate for the same week', () => {
    const first = mutationId('submit_weekly_review', review, 'user-one');
    const second = mutationId('submit_weekly_review', review, 'user-two');
    expect(first).not.toBe(second);
    expect(first).toBe('submit_weekly_review:user-one:2026-10-05');
  });

  it('keeps revisions in the same user/week queue entry', () => {
    const changed = { ...review, wantsChange: 'yes' as const };
    expect(mutationId('submit_weekly_review', changed, 'user-one'))
      .toBe(mutationId('submit_weekly_review', review, 'user-one'));
  });
});

describe('legacy offline weekly review migration', () => {
  it('migrates pending entries when no scoped entry exists', () => {
    expect(canMigrateLegacyWeeklyReview('pending', false)).toBe(true);
  });

  it('does not move an in-flight entry or collide with another queued copy', () => {
    expect(canMigrateLegacyWeeklyReview('syncing', false)).toBe(false);
    expect(canMigrateLegacyWeeklyReview('pending', true)).toBe(false);
    expect(canMigrateLegacyWeeklyReview('conflict', true)).toBe(false);
  });
});

describe('offline replay ownership', () => {
  it('only allows the same active authenticated account to replay', () => {
    expect(isReplayAccountValid('user-a', 'user-a')).toBe(true);
    expect(isReplayAccountValid('user-a', 'user-b')).toBe(false);
  });

  it('fails closed on logout, missing or malformed session identity', () => {
    expect(isReplayAccountValid('user-a', null)).toBe(false);
    expect(isReplayAccountValid('user-a', undefined)).toBe(false);
    expect(isReplayAccountValid('', '')).toBe(false);
    expect(isReplayAccountValid('user-a', '')).toBe(false);
  });
});
