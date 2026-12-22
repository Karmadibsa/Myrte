import { describe, expect, it } from 'vitest';
import type { AdminAnswerEvolution } from '@myrte/database';
import { evolutionRow, personRows, parseEvolution } from './admin-evolution-view';

const answer = (
  participant_code: string,
  milestone: AdminAnswerEvolution['answers'][number]['milestone'],
  value: number,
) => ({ participant_code, milestone, value, item: 'x' });

describe('evolutionRow', () => {
  // P03 n'a pas de bilan J28 : dans la moyenne J0, jamais dans la comparaison.
  const answers = [
    answer('P01', 'J0', 2),
    answer('P02', 'J0', 4),
    answer('P03', 'J0', 3),
    answer('P01', 'J28', 4),
    answer('P02', 'J28', 4),
  ];

  it('compares the same people only', () => {
    const row = evolutionRow(answers, { id: 'x', label: '', max: 5 });
    expect(row.means.J0).toEqual({ mean: 3, n: 3 });
    expect(row.means.J14).toBeNull();
    expect(row.change).toEqual({ from: 'J0', better: 1, same: 1, worse: 0 });
  });

  it('reads a rise as worse when lower is better', () => {
    const row = evolutionRow(answers, { id: 'x', label: '', max: 5, lowerIsBetter: true });
    expect(row.change).toMatchObject({ better: 0, same: 1, worse: 1 });
  });

  it('starts at J14 when the question is not asked at J0, and says nothing without a pair', () => {
    const later = [answer('P01', 'J14', 2), answer('P01', 'J28', 3)];
    expect(evolutionRow(later, { id: 'x', label: '', max: 5 }).change?.from).toBe('J14');
    expect(evolutionRow(later.slice(1), { id: 'x', label: '', max: 5 }).change).toBeNull();
  });

  it('keeps one person and the questions they answered', () => {
    const own = [{ ...answer('P01', 'J0', 2), item: 'a1' }, answer('P02', 'J0', 4)];
    const rows = personRows(own, 'P01');
    expect(rows).toHaveLength(1);
    expect(rows[0]!.notes).toEqual([2, null, null, null]);
  });

  it('rejects an unexpected payload', () => {
    expect(() => parseEvolution({})).toThrow('admin_evolution_payload_invalid');
  });
});
