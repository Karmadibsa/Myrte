import { describe, expect, it } from 'vitest';
import type { OfflineMutation } from './drafts';
import { pendingCreationRequestStatus } from './creation-queue';

type Item = Pick<OfflineMutation, 'kind' | 'userId' | 'payload' | 'status' | 'updatedAt'>;
const owner = 'synthetic-owner-A';
const originalRequest = '11111111-1111-4111-8111-111111111111';

const entry = (overrides: Partial<Item> = {}): Item => ({
  kind: 'create_planned_session',
  userId: owner,
  payload: { clientRequestId: originalRequest },
  status: 'pending',
  updatedAt: '2026-10-16T09:00:00Z',
  ...overrides,
});

describe('offline creation UUID preflight', () => {
  it('blocks every queued state for the same original planned request', () => {
    for (const status of ['pending', 'syncing', 'failed', 'conflict'] as const) {
      expect(pendingCreationRequestStatus(
        [entry({ status })], owner, 'create_planned_session', originalRequest,
      )).toBe(status);
    }
  });

  it('also sees spontaneous requests, without confusing different creation kinds', () => {
    const spontaneous = entry({ kind: 'create_spontaneous_session', status: 'failed' });
    expect(pendingCreationRequestStatus(
      [spontaneous], owner, 'create_spontaneous_session', originalRequest,
    )).toBe('failed');
    expect(pendingCreationRequestStatus(
      [spontaneous], owner, 'create_planned_session', originalRequest,
    )).toBeNull();
  });

  it('never reveals a different account or another request ID as a collision', () => {
    const entries = [
      entry({ userId: 'synthetic-owner-B' }),
      entry({ payload: { clientRequestId: '22222222-2222-4222-8222-222222222222' } }),
    ];
    expect(pendingCreationRequestStatus(entries, owner,
      'create_planned_session', originalRequest)).toBeNull();
  });

  it('ignores malformed queue payloads and returns only a status', () => {
    const entries = [
      entry({ payload: null }),
      entry({ payload: 'not-a-payload' }),
      entry({ payload: [] }),
      entry({ payload: {} }),
      entry({ status: 'conflict', updatedAt: '2026-10-16T11:00:00Z' }),
      entry({ status: 'failed', updatedAt: '2026-10-16T10:00:00Z' }),
    ];
    expect(pendingCreationRequestStatus(entries, owner,
      'create_planned_session', originalRequest)).toBe('conflict');
  });

  it('allows a truly absent original request, not an unverified queue read', () => {
    expect(pendingCreationRequestStatus([], owner,
      'create_planned_session', originalRequest)).toBeNull();
    expect(pendingCreationRequestStatus([entry()], '',
      'create_planned_session', originalRequest)).toBeNull();
  });
});
