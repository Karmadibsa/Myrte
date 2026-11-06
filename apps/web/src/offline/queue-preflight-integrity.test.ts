import { describe, expect, it } from 'vitest';
import type { OfflineMutation } from './drafts';
import {
  assertKnownOwnedQueueKinds,
  assertNoOtherQueuedSessionResult,
} from './queue-preflight-integrity';

type Row = Pick<OfflineMutation, 'userId' | 'kind'>;
const owner = 'owner-of-test-queue';

describe('owned queue preflight integrity', () => {
  it('accepts all known creation, result and weekly-review operations', () => {
    const kinds: Row['kind'][] = [
      'create_planned_session',
      'create_spontaneous_session',
      'record_session_result',
      'submit_weekly_review',
    ];
    expect(() =>
      assertKnownOwnedQueueKinds(
        kinds.map((kind) => ({ userId: owner, kind })),
        owner,
      ),
    ).not.toThrow();
  });

  it('blocks an unknown owned kind instead of allowing a duplicate RPC', () => {
    const unknown = { userId: owner, kind: 'old-unknown-kind' as Row['kind'] };
    expect(() => assertKnownOwnedQueueKinds([unknown], owner)).toThrow(
      'local_queue_preflight_unknown_kind',
    );
  });

  it('cannot read other accounts as evidence of a collision', () => {
    const foreign = { userId: 'another-user', kind: 'unknown' as Row['kind'] };
    expect(() => assertKnownOwnedQueueKinds([foreign], owner)).not.toThrow();
  });

  it('requires an owner to make any absence claim', () => {
    expect(() => assertKnownOwnedQueueKinds([], '')).toThrow('local_queue_preflight_missing_owner');
  });
});

const firstResultId = 'record_session_result:11111111-1111-4111-8111-111111111111';
const otherResultId = 'record_session_result:22222222-2222-4222-8222-222222222222';
const targetSession = '33333333-3333-4333-8333-333333333333';
type ResultRow = Pick<OfflineMutation, 'id' | 'userId' | 'kind' | 'payload'>;

describe('atomic session-result queue identity across multiple tabs', () => {
  const existing: ResultRow = {
    id: firstResultId,
    userId: owner,
    kind: 'record_session_result',
    payload: { sessionId: targetSession, clientRequestId: 'first-request' },
  };

  it('rejects a second UUID for the SAME session even when both tabs saw no queue initially', () => {
    expect(() =>
      assertNoOtherQueuedSessionResult([existing], owner, otherResultId, targetSession),
    ).toThrow('offline_mutation_id_reused_with_different_payload');
  });

  it('accepts a distinct session and acknowledges the exact existing UUID separately', () => {
    expect(() =>
      assertNoOtherQueuedSessionResult(
        [existing],
        owner,
        otherResultId,
        '44444444-4444-4444-8444-444444444444',
      ),
    ).not.toThrow();
    expect(() =>
      assertNoOtherQueuedSessionResult([existing], owner, firstResultId, targetSession),
    ).not.toThrow();
  });

  it('does not leak or block rows from another owner or a known unrelated kind', () => {
    expect(() =>
      assertNoOtherQueuedSessionResult(
        [
          { ...existing, userId: 'other-account' },
          { ...existing, kind: 'create_planned_session' },
        ],
        owner,
        otherResultId,
        targetSession,
      ),
    ).not.toThrow();
  });

  it('treats a corrupt session ID or an unknown local kind as unresolved identity', () => {
    for (const payload of [null, [], {}, { sessionId: 123 }, { sessionId: '' }]) {
      expect(() =>
        assertNoOtherQueuedSessionResult(
          [{ ...existing, payload }],
          owner,
          otherResultId,
          targetSession,
        ),
      ).toThrow('offline_mutation_id_reused_with_different_payload');
    }
    expect(() =>
      assertNoOtherQueuedSessionResult(
        [{ ...existing, kind: 'legacy-mutation' as ResultRow['kind'] }],
        owner,
        otherResultId,
        targetSession,
      ),
    ).toThrow('offline_mutation_id_reused_with_different_payload');
  });

  it('fails closed when owner, target session or queue key is missing', () => {
    for (const [account, id, sessionId] of [
      ['', otherResultId, targetSession],
      [owner, '', targetSession],
      [owner, otherResultId, ''],
    ] as const) {
      expect(() => assertNoOtherQueuedSessionResult([], account, id, sessionId)).toThrow(
        'offline_mutation_id_reused_with_different_payload',
      );
    }
  });
});
