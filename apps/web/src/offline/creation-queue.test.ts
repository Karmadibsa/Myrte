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
      expect(
        pendingCreationRequestStatus(
          [entry({ status })],
          owner,
          'create_planned_session',
          originalRequest,
        ),
      ).toBe(status);
    }
  });

  it('also sees spontaneous requests, without confusing different creation kinds', () => {
    const spontaneous = entry({ kind: 'create_spontaneous_session', status: 'failed' });
    expect(
      pendingCreationRequestStatus(
        [spontaneous],
        owner,
        'create_spontaneous_session',
        originalRequest,
      ),
    ).toBe('failed');
    expect(
      pendingCreationRequestStatus([spontaneous], owner, 'create_planned_session', originalRequest),
    ).toBeNull();
  });

  it('never reveals a different account or another request ID as a collision', () => {
    const entries = [
      entry({ userId: 'synthetic-owner-B' }),
      entry({ payload: { clientRequestId: '22222222-2222-4222-8222-222222222222' } }),
    ];
    expect(
      pendingCreationRequestStatus(entries, owner, 'create_planned_session', originalRequest),
    ).toBeNull();
  });

  it('fails closed if any owned same-kind row has unreadable identity, even alongside a match', () => {
    for (const payload of [null, 'not-a-payload', [], {}, { clientRequestId: 123 }]) {
      expect(() =>
        pendingCreationRequestStatus(
          [entry({ payload }), entry({ status: 'conflict', updatedAt: '2026-10-16T11:00:00Z' })],
          owner,
          'create_planned_session',
          originalRequest,
        ),
      ).toThrow('creation_queue_unreadable');
    }
  });

  it('refuses malformed status or timestamp instead of bypassing local protection', () => {
    for (const malformed of [
      { status: 'unknown' as Item['status'] },
      { updatedAt: 'not-a-date' },
      { updatedAt: '' },
    ]) {
      expect(() =>
        pendingCreationRequestStatus(
          [entry(malformed)],
          owner,
          'create_planned_session',
          originalRequest,
        ),
      ).toThrow('creation_queue_unreadable');
    }
  });

  it('ignores unreadable data from a different owner or different creation kind', () => {
    const malformed = entry({ payload: null, userId: 'other-account' });
    expect(
      pendingCreationRequestStatus([malformed], owner, 'create_planned_session', originalRequest),
    ).toBeNull();
    expect(
      pendingCreationRequestStatus(
        [entry({ kind: 'create_spontaneous_session', payload: null })],
        owner,
        'create_planned_session',
        originalRequest,
      ),
    ).toBeNull();
  });

  it('selects the newest known status if duplicate valid identities are present', () => {
    expect(
      pendingCreationRequestStatus(
        [
          entry({ status: 'failed', updatedAt: '2026-10-16T10:00:00Z' }),
          entry({ status: 'conflict', updatedAt: '2026-10-16T11:00:00Z' }),
        ],
        owner,
        'create_planned_session',
        originalRequest,
      ),
    ).toBe('conflict');
  });

  it('allows a truly absent original request, not an unverified queue read', () => {
    expect(
      pendingCreationRequestStatus([], owner, 'create_planned_session', originalRequest),
    ).toBeNull();
    expect(
      pendingCreationRequestStatus([entry()], '', 'create_planned_session', originalRequest),
    ).toBeNull();
  });
});
