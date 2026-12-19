import { describe, expect, it } from 'vitest';
import { applyFilter, countBy, participantStatus, toggleInSet } from './admin-filter';

describe('filter pills helpers', () => {
  it('toggles a value without mutating the set', () => {
    const a = new Set(['x']);
    const b = toggleInSet(a, 'y');
    expect([...a]).toEqual(['x']);
    expect([...b]).toEqual(['x', 'y']);
    expect([...toggleInSet(b, 'x')]).toEqual(['y']);
  });

  it('shows everything when no filter is active', () => {
    const rows = [{ s: 'a' }, { s: 'b' }];
    expect(applyFilter(rows, new Set<string>(), (r) => r.s)).toBe(rows);
    expect(applyFilter(rows, new Set(['b']), (r) => r.s)).toEqual([{ s: 'b' }]);
  });

  it('counts every value, including empty ones', () => {
    const rows = [{ s: 'a' }, { s: 'a' }, { s: 'b' }];
    expect(countBy(rows, ['a', 'b', 'c'] as const, (r) => r.s as 'a' | 'b' | 'c')).toEqual([
      { value: 'a', count: 2 },
      { value: 'b', count: 1 },
      { value: 'c', count: 0 },
    ]);
  });

  it('derives the participant status with withdrawal first', () => {
    const base = { withdrawn_at: null, study_completed_at: null, research_data_allowed: true };
    expect(participantStatus(base)).toBe('in_progress');
    expect(participantStatus({ ...base, research_data_allowed: false })).toBe('research_off');
    expect(participantStatus({ ...base, study_completed_at: 'x' })).toBe('completed');
    expect(participantStatus({ ...base, withdrawn_at: 'x', study_completed_at: 'x' })).toBe(
      'withdrawn',
    );
  });
});
