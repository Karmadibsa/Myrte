import { describe, expect, it } from 'vitest';
import {
  readWeeklyReviewFormDraft,
  weeklyReviewFormDraftId,
  weeklyReviewFormDraftSchema,
  weeklyReviewDraftToInput,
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
    expect(weeklyReviewFormDraftId('user-one', '2026-10-12')).not.toBe(
      weeklyReviewFormDraftId('user-one', '2026-10-05'),
    );
    expect(weeklyReviewFormDraftId('user-one', '2026-10-12')).not.toBe(
      weeklyReviewFormDraftId('user-two', '2026-10-12'),
    );
    expect(() => weeklyReviewFormDraftId('', '2026-10-12')).toThrow();
  });

  it('preserves the original request and expected server timestamp', () => {
    expect(readWeeklyReviewFormDraft(baseline)).toEqual(baseline);
  });

  it('keeps the same RPC identity but never exports its write-ahead marker', () => {
    const guarded = { ...baseline, potentiallySent: true };
    expect(readWeeklyReviewFormDraft(guarded)).toEqual(guarded);
    const input = weeklyReviewDraftToInput(guarded);
    expect(input?.clientRequestId).toBe(baseline.clientRequestId);
    expect(input?.weekStart).toBe(baseline.weekStart);
    expect(input?.helpedOrComplicatedText).toBe(baseline.reflection);
    expect(input).not.toBeNull();
    expect(input).not.toHaveProperty('potentiallySent');
    expect(readWeeklyReviewFormDraft({ ...baseline, potentiallySent: 'true' })).toBeNull();
  });

  it('garde un brouillon sans réponse, mais n’en fait jamais un envoi', () => {
    const unanswered = { ...baseline, wantsChange: null };
    expect(readWeeklyReviewFormDraft(unanswered)).toEqual(unanswered);
    expect(weeklyReviewDraftToInput(unanswered)).toBeNull();
  });

  it('accepts an unsent first review', () => {
    expect(
      weeklyReviewFormDraftSchema.safeParse({
        ...baseline,
        expectedUpdatedAt: null,
        reflection: '',
        wantsChange: 'no',
      }).success,
    ).toBe(true);
  });

  it('rejects too-long text, malformed user data and invalid timestamps', () => {
    for (const bad of [
      null,
      {},
      { ...baseline, weekStart: 'this week' },
      { ...baseline, expectedUpdatedAt: '2026-10-13' },
      { ...baseline, clientRequestId: 'bad-uuid' },
      { ...baseline, wantsChange: 'maybe' },
      { ...baseline, reflection: 'A'.repeat(2001) },
    ])
      expect(readWeeklyReviewFormDraft(bad)).toBeNull();
  });
});
