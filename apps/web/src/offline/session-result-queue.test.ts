import { describe, expect, it } from 'vitest';
import { pendingSessionResultStatus } from './session-result-queue';

const userId = 'account-one';
const sessionId = '11111111-1111-4111-8111-111111111111';
const rows = [
  {
    kind: 'record_session_result' as const,
    userId,
    status: 'pending' as const,
    updatedAt: '2026-10-15T10:00:00Z',
    payload: { sessionId },
  },
  {
    kind: 'record_session_result' as const,
    userId,
    status: 'conflict' as const,
    updatedAt: '2026-10-15T11:00:00Z',
    payload: { sessionId },
  },
  {
    kind: 'record_session_result' as const,
    userId: 'other-account',
    status: 'failed' as const,
    updatedAt: '2026-10-15T12:00:00Z',
    payload: { sessionId },
  },
  {
    kind: 'create_planned_session' as const,
    userId,
    status: 'pending' as const,
    updatedAt: '2026-10-15T13:00:00Z',
    payload: { sessionId },
  },
];

describe('pending session results after reload', () => {
  it('selects latest unsettled operation belonging to the current account and session', () => {
    expect(pendingSessionResultStatus(rows, userId, sessionId)).toBe('conflict');
    expect(pendingSessionResultStatus(rows, 'other-account', sessionId)).toBe('failed');
  });

  it('never mistakes another session for the one displayed', () => {
    expect(
      pendingSessionResultStatus(rows, userId, '22222222-2222-4222-8222-222222222222'),
    ).toBeNull();
  });

  it('ignores unrelated mutation kinds and another owner', () => {
    expect(
      pendingSessionResultStatus(
        [
          {
            kind: 'record_session_result',
            userId: 'other-account',
            status: 'pending',
            updatedAt: '2026-10-15T10:00:00Z',
            payload: null,
          },
          {
            kind: 'create_planned_session',
            userId,
            status: 'pending',
            updatedAt: '2026-10-15T11:00:00Z',
            payload: { sessionId },
          },
        ],
        userId,
        sessionId,
      ),
    ).toBeNull();
  });

  it('blocks new result submission if any owned result identity is unreadable', () => {
    for (const payload of [null, [], {}, 'bad-payload', { sessionId: 123 }]) {
      expect(() =>
        pendingSessionResultStatus(
          [
            {
              kind: 'record_session_result',
              userId,
              status: 'pending',
              updatedAt: '2026-10-15T10:00:00Z',
              payload,
            },
          ],
          userId,
          sessionId,
        ),
      ).toThrow('session_result_queue_unreadable');
    }
  });

  it('blocks even with another readable session if a corrupt entry exists', () => {
    expect(() =>
      pendingSessionResultStatus(
        [
          ...rows,
          {
            kind: 'record_session_result',
            userId,
            status: 'failed',
            updatedAt: '2026-10-15T12:00:00Z',
            payload: null,
          },
        ],
        userId,
        sessionId,
      ),
    ).toThrow('session_result_queue_unreadable');
    expect(() =>
      pendingSessionResultStatus(
        [
          {
            kind: 'record_session_result',
            userId,
            status: 'pending',
            updatedAt: 'not-a-date',
            payload: { sessionId },
          },
        ],
        userId,
        sessionId,
      ),
    ).toThrow('session_result_queue_unreadable');
  });
});
