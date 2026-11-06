import { describe, expect, it } from 'vitest';
import { confirmedOwnSessionResultReceipt } from './session-result-receipt';

const owner = 'synthetic-account-A';
const sessionId = '11111111-1111-4111-8111-111111111111';
const clientRequestId = '22222222-2222-4222-8222-222222222222';
const resultStatus = 'completed_adapted';
const received = {
  id: sessionId,
  user_id: owner,
  origin: 'planned',
  result_client_request_id: clientRequestId,
  result_status: resultStatus,
};

const read = (data: unknown) =>
  confirmedOwnSessionResultReceipt(data, owner, sessionId, clientRequestId, resultStatus);

describe('read-only session result idempotency receipt', () => {
  it('confirms only the exact original account, resource, request and status', () => {
    expect(read(received)).toEqual({ id: sessionId });
    expect(read([received])).toEqual({ id: sessionId });
  });

  it('does not infer an old result from a different result or request id', () => {
    for (const mismatch of [
      { ...received, user_id: 'synthetic-account-B' },
      { ...received, result_client_request_id: '33333333-3333-4333-8333-333333333333' },
      { ...received, result_status: 'completed_as_planned' },
      { ...received, origin: 'spontaneous' },
      { ...received, id: '44444444-4444-4444-8444-444444444444' },
    ]) {
      expect(read(mismatch)).toBeNull();
    }
  });

  it('does not treat a missing or ambiguous receipt as proof of a failed request', () => {
    for (const mismatch of [null, undefined, [], [received, received], {}, 'not found']) {
      expect(read(mismatch)).toBeNull();
    }
  });

  it('requires nonempty identity fields before acknowledging a private result', () => {
    expect(
      confirmedOwnSessionResultReceipt(received, '', sessionId, clientRequestId, resultStatus),
    ).toBeNull();
    expect(
      confirmedOwnSessionResultReceipt(received, owner, '', clientRequestId, resultStatus),
    ).toBeNull();
    expect(
      confirmedOwnSessionResultReceipt(received, owner, sessionId, '', resultStatus),
    ).toBeNull();
  });
});
