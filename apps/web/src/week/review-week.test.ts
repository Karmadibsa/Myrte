import { describe, expect, it } from 'vitest';
import { isValidReviewWeek } from './review-week';

describe('weekly review local-Monday validation', () => {
  const currentMonday = '2026-10-12';

  it('accepts the current and past Monday with the real calendar date', () => {
    expect(isValidReviewWeek('2026-10-12', currentMonday)).toBe(true);
    expect(isValidReviewWeek('2026-10-05', currentMonday)).toBe(true);
    expect(isValidReviewWeek('2025-12-29', currentMonday)).toBe(true);
    expect(isValidReviewWeek('2026-03-30', currentMonday)).toBe(true);
    expect(isValidReviewWeek('2026-10-26', '2026-10-26')).toBe(true);
  });

  it('rejects a Tuesday, Sunday and any week in the future', () => {
    expect(isValidReviewWeek('2026-10-13', currentMonday)).toBe(false);
    expect(isValidReviewWeek('2026-10-11', currentMonday)).toBe(false);
    expect(isValidReviewWeek('2026-10-19', currentMonday)).toBe(false);
  });

  it('rejects impossible dates and misleading date-shaped strings', () => {
    for (const value of [
      '2026-02-30',
      '2026-13-12',
      '2026-00-12',
      '2026-10-12T00:00:00',
      '2026-1-12',
      '',
      'not-a-date',
      '2026-10-12foo',
    ]) {
      expect(isValidReviewWeek(value, currentMonday)).toBe(false);
    }
  });

  it('does not treat a calendar date as midnight UTC around DST transitions', () => {
    // Both dates are valid local Mondays; the offset on the intervening
    // Sunday changed, but the week identifier remains a calendar date.
    expect(isValidReviewWeek('2026-03-23', '2026-03-30')).toBe(true);
    expect(isValidReviewWeek('2026-03-30', '2026-03-30')).toBe(true);
    expect(isValidReviewWeek('2026-10-19', '2026-10-26')).toBe(true);
  });
});
