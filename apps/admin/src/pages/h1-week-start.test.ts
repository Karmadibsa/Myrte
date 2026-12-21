import { describe, expect, it } from 'vitest';
import { mondayForH1Date, shiftH1Week } from './h1-week-start';

describe('research H1 ISO-week boundary', () => {
  it('keeps Mondays unchanged', () => {
    expect(mondayForH1Date('2026-10-12')).toBe('2026-10-12');
  });
  it('maps a Sunday to the previous Monday, even across a month or year', () => {
    expect(mondayForH1Date('2026-10-18')).toBe('2026-10-12');
    expect(mondayForH1Date('2027-01-03')).toBe('2026-12-28');
  });
  it('is unaffected by European summer/winter time switches', () => {
    expect(mondayForH1Date('2026-03-29')).toBe('2026-03-23');
    expect(mondayForH1Date('2026-10-25')).toBe('2026-10-19');
  });
  it('rejects impossible or missing date-only values', () => {
    for (const value of ['', '2026-02-30', '2026-13-01', '2026-10-12T12:00:00Z', '12/10/2026']) {
      expect(mondayForH1Date(value)).toBeNull();
    }
  });
});

it('moves by whole weeks across a year and a clock change', () => {
  expect(shiftH1Week('2026-12-28', 1)).toBe('2027-01-04');
  expect(shiftH1Week('2027-03-29', -1)).toBe('2027-03-22');
});
