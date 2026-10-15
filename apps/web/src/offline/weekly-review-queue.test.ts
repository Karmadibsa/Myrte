import { describe, expect, it } from 'vitest';
import { pendingWeeklyReviewStatus } from './weekly-review-queue';

const userId = 'synthetic-user-one';
const weekStart = '2026-10-12';

const base = {
  userId, kind: 'submit_weekly_review' as const,
  updatedAt: '2026-10-15T10:00:00.000Z',
  status: 'pending' as const,
  payload: { weekStart },
};

describe('review queue ownership and duplicate protection', () => {
  it('finds the already-queued review for the active account and week', () => {
    expect(pendingWeeklyReviewStatus([base], userId, weekStart)).toBe('pending');
    expect(pendingWeeklyReviewStatus([base], 'synthetic-user-two', weekStart)).toBeNull();
    expect(pendingWeeklyReviewStatus([base], userId, '2026-10-05')).toBeNull();
  });

  it('also blocks a second submission while replaying or awaiting conflict resolution', () => {
    for (const status of ['pending', 'syncing', 'conflict', 'failed'] as const) {
      expect(pendingWeeklyReviewStatus([{ ...base, status }], userId, weekStart)).toBe(status);
    }
  });

  it('never inspects or accepts an unrelated kind or malformed private payload', () => {
    expect(pendingWeeklyReviewStatus([
      { ...base, kind: 'record_session_result' },
      { ...base, payload: null },
      { ...base, payload: { weekStart: 'another-week' } },
      { ...base, userId: 'synthetic-user-two' },
    ], userId, weekStart)).toBeNull();
  });

  it('returns the most recently updated matching pending review', () => {
    const rows = [
      { ...base, status: 'conflict' as const, updatedAt: '2026-10-15T11:00:00Z' },
      { ...base, status: 'pending' as const, updatedAt: '2026-10-15T12:00:00Z' },
    ];
    expect(pendingWeeklyReviewStatus(rows, userId, weekStart)).toBe('pending');
  });
});
