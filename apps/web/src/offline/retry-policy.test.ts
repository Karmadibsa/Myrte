import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  canRetryOfflineFailure,
  classifyOfflineTransportFailure,
  classifyThrownOfflineFailure,
  isOfflineConflictError,
  isRetriableTransportError,
} from './retry-policy';

describe('offline retry policy', () => {
  it('recognizes common browser transport failures', () => {
    expect(isRetriableTransportError('Failed to fetch')).toBe(true);
    expect(isRetriableTransportError('NetworkError when attempting to fetch resource.')).toBe(true);
    expect(isRetriableTransportError('Load failed')).toBe(true);
  });

  it('classifies optimistic and idempotency mismatches as conflicts', () => {
    expect(isOfflineConflictError({ code: '40001', message: 'serialization conflict' })).toBe(true);
    expect(
      isOfflineConflictError({
        code: '23514',
        message: 'client_request_id_reused_with_different_payload',
      }),
    ).toBe(true);
    expect(isOfflineConflictError({ code: '42501', message: 'permission denied' })).toBe(false);
  });

  it('keeps a transport failure pending before the retry ceiling', () => {
    expect(classifyOfflineTransportFailure('Failed to fetch', 4)).toEqual({
      retriable: true,
      terminal: false,
    });
  });

  it('terminalizes a transport failure at the retry ceiling', () => {
    expect(classifyOfflineTransportFailure('Failed to fetch', 5)).toEqual({
      retriable: true,
      terminal: true,
    });
  });

  it('terminalizes a non-transport server error immediately', () => {
    expect(classifyOfflineTransportFailure('permission denied', 1)).toEqual({
      retriable: false,
      terminal: true,
    });
  });

  it('terminalizes a stale payload immediately with a stable error code', () => {
    const parsed = z.object({ value: z.string() }).safeParse({ value: 42 });
    if (parsed.success) throw new Error('expected schema failure');

    expect(classifyThrownOfflineFailure(parsed.error, 1)).toEqual({
      retriable: false,
      terminal: true,
      lastError: 'invalid_offline_payload',
    });
  });

  it('keeps a thrown network error pending before the retry ceiling', () => {
    expect(classifyThrownOfflineFailure(new Error('network unavailable'), 2)).toEqual({
      retriable: true,
      terminal: false,
      lastError: 'network_error',
    });
  });
  it('never persists a raw SQL message, URL or fake secret from replay errors', () => {
    const secret = 'SYNTHETIC-SECRET-DO-NOT-PERSIST-123';
    const serverMessage = `SQL failed at https://example.test/rpc?token=${secret}`;
    const failed = classifyThrownOfflineFailure(new Error(serverMessage), 1);
    expect(failed.lastError).toBe('offline_mutation_replay_failed');
    expect(failed.lastError).not.toContain(secret);
    expect(failed.lastError).not.toContain('SQL');

    const networkMessage = `Failed to fetch https://example.test/?token=${secret}`;
    const pending = classifyThrownOfflineFailure(new Error(networkMessage), 1);
    expect(pending.lastError).toBe('network_error');
    expect(pending.lastError).not.toContain(secret);
    expect(canRetryOfflineFailure(pending.lastError)).toBe(false);
    expect(canRetryOfflineFailure(pending.lastError, false)).toBe(false);
    expect(canRetryOfflineFailure(pending.lastError, false, false)).toBe(true);
  });

  it('only offers manual retry for transport failures', () => {
    expect(canRetryOfflineFailure('Failed to fetch')).toBe(false);
    expect(canRetryOfflineFailure('network unavailable', true)).toBe(false);
    expect(canRetryOfflineFailure('network unavailable', false)).toBe(false);
    expect(canRetryOfflineFailure('network unavailable', false, true)).toBe(false);
    // A legacy row without uncertainty metadata cannot prove non-dispatch.
    expect(canRetryOfflineFailure('network unavailable', false, undefined)).toBe(false);
    expect(canRetryOfflineFailure('network unavailable', false, false)).toBe(true);
    expect(canRetryOfflineFailure('invalid_offline_payload')).toBe(false);
    expect(canRetryOfflineFailure('permission denied')).toBe(false);
    expect(canRetryOfflineFailure()).toBe(false);
  });
});
