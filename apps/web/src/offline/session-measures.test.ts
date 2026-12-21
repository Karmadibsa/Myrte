import { describe, expect, it } from 'vitest';
import type { OfflineMutation } from './drafts';
import { withAddedMeasures } from './session-measures';

const sessionId = '11111111-1111-4111-8111-111111111111';
const clientRequestId = '33333333-3333-4333-8333-333333333333';
const measures = { feelingScore: 3, actualDurationMinutes: 40, actualDistanceMeters: null };

function row(patch: Partial<OfflineMutation> = {}, payload: object = {}): OfflineMutation {
  return {
    id: `record_session_result:${clientRequestId}`,
    userId: 'me',
    kind: 'record_session_result',
    payload: {
      sessionId,
      clientRequestId,
      expectedUpdatedAt: '2026-12-21T10:00:00.000Z',
      resultStatus: 'completed_as_planned',
      ...payload,
    },
    status: 'pending',
    attemptCount: 0,
    dispatchAttempted: false,
    uncertainServerOutcome: false,
    createdAt: '2026-12-21T10:00:00.000Z',
    updatedAt: '2026-12-21T10:00:00.000Z',
    expiresAt: '2026-12-28T10:00:00.000Z',
    ...patch,
  };
}

describe('withAddedMeasures', () => {
  it('completes a waiting result and keeps its request identifier', () => {
    expect(withAddedMeasures(row(), 'me', sessionId, measures)).toMatchObject({
      clientRequestId,
      resultStatus: 'completed_as_planned',
      feelingScore: 3,
      actualDurationMinutes: 40,
      actualDistanceMeters: null,
    });
  });

  it('never replaces an answer already given, including zero', () => {
    const next = withAddedMeasures(row({}, { feelingScore: 0 }), 'me', sessionId, measures);
    expect(next).toMatchObject({ feelingScore: 0, actualDurationMinutes: 40 });
  });

  it.each([
    ['missing', undefined],
    ['another account', row({ userId: 'other' })],
    ['another kind', row({ kind: 'submit_weekly_review' })],
    ['being sent', row({ status: 'syncing', claimToken: 'x' })],
    ['already attempted', row({ attemptCount: 1 })],
    ['possibly dispatched', row({ dispatchAttempted: true })],
    ['legacy without dispatch flag', row({ dispatchAttempted: undefined })],
    ['uncertain outcome', row({ uncertainServerOutcome: true })],
    ['failed', row({ status: 'failed', lastError: 'rpc_unconfirmed' })],
    ['another session', row({}, { sessionId: '22222222-2222-4222-8222-222222222222' })],
    ['cancelled', row({}, { resultStatus: 'cancelled' })],
  ])('refuses a request that is %s', (_label, entry) => {
    expect(withAddedMeasures(entry, 'me', sessionId, measures)).toBeNull();
  });

  it('refuses out of range values', () => {
    expect(withAddedMeasures(row(), 'me', sessionId, { ...measures, feelingScore: 9 })).toBeNull();
  });
});
