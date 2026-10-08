import { describe, expect, it } from 'vitest';
import { mutationId } from './mutations';

const review = {
  weekStart: '2026-10-05',
  wantsChange: 'unsure' as const,
  helpedOrComplicatedText: '',
  expectedUpdatedAt: null,
  clientRequestId: 'd51e75d8-e8d1-4a61-9dd3-cda590ee15d5',
};

describe('offline weekly review identities', () => {
  it('keeps distinct users separate for the same week', () => {
    const first = mutationId('submit_weekly_review', review, 'user-one');
    const second = mutationId('submit_weekly_review', review, 'user-two');
    expect(first).not.toBe(second);
    expect(first).toBe('submit_weekly_review:user-one:2026-10-05');
  });

  it('keeps revisions in the same user/week queue entry', () => {
    const changed = { ...review, wantsChange: 'yes' as const };
    expect(mutationId('submit_weekly_review', changed, 'user-one'))
      .toBe(mutationId('submit_weekly_review', review, 'user-one'));
  });
});
