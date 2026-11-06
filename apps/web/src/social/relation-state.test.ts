import { describe, expect, it } from 'vitest';
import { visibleRelationState } from './relation-state';

const current = {
  userId: 'account-a',
  relationId: 'friendship-a',
  goal: 'SYNTHETIC-PRIVATE-GOAL',
  effectivePermission: true,
};
const empty = (userId: string | null, relationId: string | null) => ({
  userId,
  relationId,
  goal: null as string | null,
  effectivePermission: null as boolean | null,
});

describe('relationship settings isolation', () => {
  it('shows private relationship data only for the same account and friendship', () => {
    expect(
      visibleRelationState(
        current,
        'account-a',
        'friendship-a',
        empty('account-a', 'friendship-a'),
      ),
    ).toBe(current);
    expect(
      visibleRelationState(current, 'account-b', 'friendship-a', empty('account-b', 'friendship-a'))
        .goal,
    ).toBeNull();
    expect(
      visibleRelationState(current, 'account-a', 'friendship-b', empty('account-a', 'friendship-b'))
        .goal,
    ).toBeNull();
    expect(
      visibleRelationState(current, null, 'friendship-a', empty(null, 'friendship-a')).goal,
    ).toBeNull();
  });
  it('hides old effective permissions instead of interpreting unknown as denied', () => {
    expect(
      visibleRelationState(current, 'account-b', 'friendship-a', empty('account-b', 'friendship-a'))
        .effectivePermission,
    ).toBeNull();
  });
});
