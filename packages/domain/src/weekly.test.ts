import { describe, expect, it } from 'vitest';
import { submitWeeklyReviewInputSchema } from './weekly';

const requestId = '11111111-1111-4111-8111-111111111111';

describe('weekly review input', () => {
  it('accepts the two-question payload with concurrency metadata', () => {
    expect(
      submitWeeklyReviewInputSchema.safeParse({
        weekStart: '2026-10-05',
        helpedOrComplicatedText: 'Le trajet a compliqué la semaine.',
        wantsChange: 'unsure',
        expectedUpdatedAt: null,
        clientRequestId: requestId,
      }).success,
    ).toBe(true);
  });

  it('accepts an optimistic concurrency timestamp for an existing review', () => {
    expect(
      submitWeeklyReviewInputSchema.safeParse({
        weekStart: '2026-10-05',
        wantsChange: 'no',
        expectedUpdatedAt: '2026-10-06T10:30:00.000Z',
        clientRequestId: requestId,
      }).success,
    ).toBe(true);
  });

  it('rejects a Tuesday as a weekly review start', () => {
    expect(
      submitWeeklyReviewInputSchema.safeParse({
        weekStart: '2026-10-06',
        wantsChange: 'unsure',
        clientRequestId: requestId,
      }).success,
    ).toBe(false);
  });

  it('rejects arbitrary answer values', () => {
    expect(
      submitWeeklyReviewInputSchema.safeParse({
        weekStart: '2026-10-05',
        wantsChange: 'maybe',
        clientRequestId: requestId,
      }).success,
    ).toBe(false);
  });

  it('rejects a missing idempotency key', () => {
    expect(
      submitWeeklyReviewInputSchema.safeParse({
        weekStart: '2026-10-05',
        wantsChange: 'unsure',
      }).success,
    ).toBe(false);
  });
});
