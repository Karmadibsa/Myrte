import { describe, expect, it } from 'vitest';
import { teamNames, teamsAreSettled, type TeamMember } from './team-balance';

const member = (user_id: string, team: number | null, status = 'accepted'): TeamMember => ({
  user_id,
  display: user_id.toUpperCase(),
  is_me: user_id === 'a',
  status,
  team,
});

describe('équipes équilibrées', () => {
  it('ne propose plus rien quand le défi a commencé et que tout le monde est placé', () => {
    const placed = [member('a', 1), member('b', 2)];
    expect(teamsAreSettled(placed, '2026-12-21', '2026-12-22')).toBe(true);
    expect(teamsAreSettled(placed, '2026-12-28', '2026-12-22')).toBe(false);
    expect(teamsAreSettled([...placed, member('c', null)], '2026-12-21', '2026-12-22')).toBe(false);
    expect(
      teamsAreSettled([...placed, member('c', 1, 'invited')], '2026-12-21', '2026-12-22'),
    ).toBe(false);
  });

  it('montre les personnes déjà fixées avec les places proposées', () => {
    const members = [member('a', null), member('b', 2), member('c', 1)];
    const proposal = [
      { user_id: 'a', team: 1 as const },
      { user_id: 'c', team: 2 as const },
    ];
    expect(teamNames(members, proposal, 1)).toEqual(['Vous']);
    expect(teamNames(members, proposal, 2)).toEqual(['B', 'C']);
  });
});
