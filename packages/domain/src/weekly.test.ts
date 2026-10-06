import { describe, expect, it } from 'vitest';
import { submitWeeklyReviewInputSchema } from './weekly';

describe('weekly review input', () => {
  it('accepts the two-question payload', () => {
    expect(submitWeeklyReviewInputSchema.safeParse({
      weekStart: '2026-10-05',
      helpedOrComplicatedText: 'Le trajet a compliqué la semaine.',
      wantsChange: 'unsure',
    }).success).toBe(true);
  });

  it('rejects arbitrary answer values', () => {
    expect(submitWeeklyReviewInputSchema.safeParse({ weekStart: '2026-10-05', wantsChange: 'maybe' }).success).toBe(false);
  });
});
