import { describe, expect, it } from 'vitest';
import {
  readWeeklyReviewFormDraft,
  weeklyReviewFormDraftId,
  weeklyReviewFormDraftSchema,
} from './weekly-review-form-draft';

const baseline = {
  weekStart: '2026-10-12',
  clientRequestId: '11111111-1111-4111-8111-111111111111',
  expectedUpdatedAt: '2026-10-13T18:30:00.000+02:00',
  reflection: 'Une semaine un peu différente',
  wantsChange: 'unsure' as const,
};

describe('per-week resumable review drafts', () => {
  it('keeps accounts and weeks isolated', () => {
    expect(weeklyReviewFormDraftId('user-one', '2026-10-12'))
      .not.toBe(weeklyReviewFormDraftId('user-one', '2026-10-05'));
    expect(weeklyReviewFormDraftId('user-one', '2026-10-12'))
      .not.toBe(weeklyReviewFormDraftId('user-two', '2026-10-12'));
    expect(() => weeklyReviewFormDraftId('', '2026-10-12')).toThrow();
  });

  it('preserves the original request and expected server timestamp', () => {
    expect(readWeeklyReviewFormDraft(baseline)).toEqual(baseline);
  });

  it('accepts an unsent first review', () => {
    expect(weeklyReviewFormDraftSchema.safeParse({
      ...baseline, expectedUpdatedAt: null, reflection: '', wantsChange: 'no',
    }).success).toBe(true);
  });

  it('rejects too-long text, malformed user data and invalid timestamps', () => {
    for (const bad of [
      null, {}, { ...baseline, weekStart: 'this week' },
      { ...baseline, expectedUpdatedAt: '2026-10-13' },
      { ...baseline, clientRequestId: 'bad-uuid' },
      { ...baseline, wantsChange: 'maybe' },
      { ...baseline, reflection: 'A'.repeat(2001) },
    ]) expect(readWeeklyReviewFormDraft(bad)).toBeNull();
  });
});
