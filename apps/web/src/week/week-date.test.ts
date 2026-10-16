import { describe, expect, it } from 'vitest';
import { spontaneousSessionDate } from './week-date';

describe('week spontaneous session local date mirrors the SQL profile timezone', () => {
  it('moves a Sunday UTC evening session to Monday in Europe/Paris', () => {
    expect(spontaneousSessionDate('2026-10-11T22:30:00Z', 'Europe/Paris'))
      .toBe('2026-10-12');
    expect(spontaneousSessionDate('2026-10-11T22:30:00Z', 'America/New_York'))
      .toBe('2026-10-11');
  });

  it('moves an early Monday UTC event to Sunday for US timezones', () => {
    expect(spontaneousSessionDate('2026-10-12T02:30:00Z', 'America/Los_Angeles'))
      .toBe('2026-10-11');
    expect(spontaneousSessionDate('2026-10-12T02:30:00Z', 'Europe/Paris'))
      .toBe('2026-10-12');
  });

  it('handles the skipped and repeated clock hours at Paris DST transitions', () => {
    expect(spontaneousSessionDate('2026-03-29T01:30:00Z', 'Europe/Paris'))
      .toBe('2026-03-29');
    expect(spontaneousSessionDate('2026-10-25T00:30:00Z', 'Europe/Paris'))
      .toBe('2026-10-25');
    expect(spontaneousSessionDate('2026-10-25T01:30:00Z', 'Europe/Paris'))
      .toBe('2026-10-25');
  });

  it('rejects invalid inputs without grouping a session under a made-up date', () => {
    expect(spontaneousSessionDate('', 'Europe/Paris')).toBeNull();
    expect(spontaneousSessionDate('not-a-date', 'Europe/Paris')).toBeNull();
    expect(spontaneousSessionDate('2026-10-12T14:30:00Z', '')).toBeNull();
    expect(spontaneousSessionDate('2026-10-12T14:30:00Z', 'Not/AZone')).toBeNull();
  });
});
