import { describe, expect, it } from 'vitest';
import { confirmedOwnSessionReceipt, confirmedOwnWeeklyReviewReceipt } from './read-only-receipt';

const owner = '11111111-1111-4111-8111-111111111111';
const stranger = '22222222-2222-4222-8222-222222222222';
const request = '33333333-3333-4333-8333-333333333333';
const otherRequest = '44444444-4444-4444-8444-444444444444';
const id = '55555555-5555-4555-8555-555555555555';

describe('read-only session receipt ownership and request identity', () => {
  const row = {
    id,
    user_id: owner,
    client_request_id: request,
    origin: 'spontaneous',
  };

  it('confirms the exact user, request, origin and a valid UUID', () => {
    expect(confirmedOwnSessionReceipt(row, owner, request, 'spontaneous')).toEqual({ id });
    expect(confirmedOwnSessionReceipt([row], owner, request, 'spontaneous')).toEqual({ id });
  });

  it('never accepts a row with the wrong owner, origin or request UUID', () => {
    expect(
      confirmedOwnSessionReceipt({ ...row, user_id: stranger }, owner, request, 'spontaneous'),
    ).toBeNull();
    expect(
      confirmedOwnSessionReceipt({ ...row, origin: 'planned' }, owner, request, 'spontaneous'),
    ).toBeNull();
    expect(
      confirmedOwnSessionReceipt(
        { ...row, client_request_id: otherRequest },
        owner,
        request,
        'spontaneous',
      ),
    ).toBeNull();
    expect(
      confirmedOwnSessionReceipt({ ...row, id: 'not-an-id' }, owner, request, 'spontaneous'),
    ).toBeNull();
    expect(confirmedOwnSessionReceipt({ id }, owner, request, 'spontaneous')).toBeNull();
  });

  it('refuses untrusted, ambiguous or unscoped return values', () => {
    expect(confirmedOwnSessionReceipt(null, owner, request, 'spontaneous')).toBeNull();
    expect(confirmedOwnSessionReceipt([row, row], owner, request, 'spontaneous')).toBeNull();
    expect(confirmedOwnSessionReceipt(row, '', request, 'spontaneous')).toBeNull();
    expect(confirmedOwnSessionReceipt(row, owner, '', 'spontaneous')).toBeNull();
  });
});

describe('read-only weekly review receipt exactness', () => {
  const row = {
    id,
    user_id: owner,
    week_start: '2026-10-12',
    last_client_request_id: request,
  };

  it('confirms the same week and the latest request only', () => {
    expect(confirmedOwnWeeklyReviewReceipt(row, owner, request, '2026-10-12')).toEqual({ id });
  });

  it('rejects another week, request, account or incomplete server row', () => {
    expect(
      confirmedOwnWeeklyReviewReceipt(
        { ...row, week_start: '2026-10-05' },
        owner,
        request,
        '2026-10-12',
      ),
    ).toBeNull();
    expect(
      confirmedOwnWeeklyReviewReceipt(
        { ...row, last_client_request_id: otherRequest },
        owner,
        request,
        '2026-10-12',
      ),
    ).toBeNull();
    expect(
      confirmedOwnWeeklyReviewReceipt({ ...row, user_id: stranger }, owner, request, '2026-10-12'),
    ).toBeNull();
    expect(confirmedOwnWeeklyReviewReceipt({ id }, owner, request, '2026-10-12')).toBeNull();
    expect(confirmedOwnWeeklyReviewReceipt([row, row], owner, request, '2026-10-12')).toBeNull();
  });
});
