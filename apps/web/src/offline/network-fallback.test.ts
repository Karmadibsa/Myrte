import { describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isUncertainNetworkFailure, saveUncertainSubmissionLocally } from './network-fallback';

describe('manual offline fallback eligibility', () => {
  it('offers rescue after an uncertain network transport failure', () => {
    expect(isUncertainNetworkFailure(new Error('Failed to fetch'))).toBe(true);
    expect(
      isUncertainNetworkFailure({ message: 'NetworkError when attempting to fetch resource.' }),
    ).toBe(true);
    expect(isUncertainNetworkFailure(new Error('Load failed'))).toBe(true);
  });

  it('does not treat validation, permissions or server conflicts as transport failures', () => {
    for (const error of [
      null,
      undefined,
      {},
      { message: 'permission denied' },
      { message: 'client_request_id_reused_with_different_payload', code: '40001' },
      { message: 'invalid input syntax for type uuid' },
      { message: 'unauthorized' },
      500,
    ])
      expect(isUncertainNetworkFailure(error)).toBe(false);
  });

  it('does not reinterpret arbitrary secret-containing backend messages as network errors', () => {
    expect(
      isUncertainNetworkFailure({
        message: 'SQL exception; internal token=SYNTHETIC-SECRET-123',
      }),
    ).toBe(false);
  });
});

describe('uncertain RPC fallback is restricted to its initiating JWT', () => {
  const owner = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const originalToken = 'synthetic-jwt-at-rpc-dispatch';
  const fakeMutation = {
    kind: 'create_planned_session' as const,
    payload: {
      activityTypeId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      planningPrecision: 'date' as const,
      plannedDate: '2026-10-15',
      clientRequestId: '11111111-1111-4111-8111-111111111111',
    },
  };

  const clientWith = (id: string | null, token: string | null): SupabaseClient =>
    ({
      auth: {
        getSession: () =>
          Promise.resolve({
            data: { session: id && token ? { user: { id }, access_token: token } : null },
            error: null,
          }),
      },
    }) as unknown as SupabaseClient;

  it('rejects a missing initiating JWT before any Dexie or network work', async () => {
    await expect(
      saveUncertainSubmissionLocally(clientWith(owner, originalToken), owner, fakeMutation, ''),
    ).rejects.toThrow('offline_fallback_requires_session');
  });

  it('rejects a same-owner token refresh after the original RPC lost its response', async () => {
    await expect(
      saveUncertainSubmissionLocally(
        clientWith(owner, 'synthetic-jwt-after-refresh'),
        owner,
        fakeMutation,
        originalToken,
      ),
    ).rejects.toThrow('offline_fallback_session_changed');
  });

  it('rejects switching to another account or signing out before preserving intent', async () => {
    await expect(
      saveUncertainSubmissionLocally(
        clientWith('another-account', originalToken),
        owner,
        fakeMutation,
        originalToken,
      ),
    ).rejects.toThrow('offline_fallback_session_changed');
    await expect(
      saveUncertainSubmissionLocally(clientWith(null, null), owner, fakeMutation, originalToken),
    ).rejects.toThrow('offline_fallback_session_changed');
  });
});
