import { describe, expect, it } from 'vitest';
import type { OfflineMutation } from './drafts';
import { assertKnownOwnedQueueKinds } from './queue-preflight-integrity';

type Row = Pick<OfflineMutation, 'userId' | 'kind'>;
const owner = 'owner-of-test-queue';

describe('owned queue preflight integrity', () => {
  it('accepts all known creation, result and weekly-review operations', () => {
    const kinds: Row['kind'][] = [
      'create_planned_session', 'create_spontaneous_session',
      'record_session_result', 'submit_weekly_review',
    ];
    expect(() => assertKnownOwnedQueueKinds(
      kinds.map(kind => ({ userId: owner, kind })), owner,
    )).not.toThrow();
  });

  it('blocks an unknown owned kind instead of allowing a duplicate RPC', () => {
    const unknown = { userId: owner, kind: 'old-unknown-kind' as Row['kind'] };
    expect(() => assertKnownOwnedQueueKinds([unknown], owner))
      .toThrow('local_queue_preflight_unknown_kind');
  });

  it('cannot read other accounts as evidence of a collision', () => {
    const foreign = { userId: 'another-user', kind: 'unknown' as Row['kind'] };
    expect(() => assertKnownOwnedQueueKinds([foreign], owner)).not.toThrow();
  });

  it('requires an owner to make any absence claim', () => {
    expect(() => assertKnownOwnedQueueKinds([], ''))
      .toThrow('local_queue_preflight_missing_owner');
  });
});
