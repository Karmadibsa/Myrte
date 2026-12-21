import { expect, it } from 'vitest';
import { sortStudyActions } from './admin-study-actions-view';

it('shows what is to do first, then what is next, then the latest past', () => {
  const row = (status: string, due_at: string | null) => ({ status, due_at });
  expect(
    sortStudyActions([
      row('completed', '2026-12-01'),
      row('upcoming', '2027-01-10'),
      row('completed', '2026-12-10'),
      row('available', '2026-12-20'),
      row('upcoming', '2027-01-02'),
    ]).map((r) => r.due_at),
  ).toEqual(['2026-12-20', '2027-01-02', '2027-01-10', '2026-12-10', '2026-12-01']);
});
