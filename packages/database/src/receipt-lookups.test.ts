import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { findOwnSessionReceipt } from './sessions';
import { findOwnWeeklyReviewReceipt } from './weekly';

const owner = '11111111-1111-4111-8111-111111111111';
const requestId = '22222222-2222-4222-8222-222222222222';

function fakeClient(
  options: {
    firstUser?: string;
    lastUser?: string;
    firstToken?: string;
    lastToken?: string;
    data?: unknown;
    error?: { message: string } | null;
  } = {},
) {
  const filters: Array<[string, string]> = [];
  const maybeSingle = vi.fn().mockResolvedValue({
    data: options.data ?? null,
    error: options.error ?? null,
  });
  const builder = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn((field: string, value: string) => {
      filters.push([field, value]);
      return builder;
    }),
    maybeSingle,
  };
  const from = vi.fn().mockReturnValue(builder);
  const getSession = vi
    .fn()
    .mockResolvedValueOnce({
      data: {
        session: {
          user: { id: options.firstUser ?? owner },
          access_token: options.firstToken ?? 'synthetic-token-one',
        },
      },
      error: null,
    })
    .mockResolvedValueOnce({
      data: {
        session: {
          user: { id: options.lastUser ?? owner },
          access_token: options.lastToken ?? 'synthetic-token-one',
        },
      },
      error: null,
    });
  const client = { from, auth: { getSession } } as unknown as SupabaseClient;
  return { client, from, filters, builder, getSession };
}

describe('read-only request receipt lookups', () => {
  it('selects only the same user, exact request and session origin', async () => {
    const fake = fakeClient({
      data: { id: '33333333-3333-4333-8333-333333333333', origin: 'spontaneous' },
    });
    const result = await findOwnSessionReceipt(fake.client, owner, requestId, 'spontaneous');
    expect(result.error).toBeNull();
    expect(fake.from).toHaveBeenCalledWith('sessions');
    expect(fake.builder.select).toHaveBeenCalledWith('id,user_id,origin,client_request_id');
    expect(fake.filters).toEqual([
      ['user_id', owner],
      ['client_request_id', requestId],
      ['origin', 'spontaneous'],
    ]);
    expect(fake.getSession).toHaveBeenCalledTimes(2);
  });

  it('reads only the original weekly review request within its week', async () => {
    const fake = fakeClient();
    const result = await findOwnWeeklyReviewReceipt(fake.client, owner, requestId, '2026-10-12');
    expect(result.data).toBeNull();
    expect(fake.from).toHaveBeenCalledWith('weekly_reviews');
    expect(fake.builder.select).toHaveBeenCalledWith(
      'id,user_id,week_start,last_client_request_id',
    );
    expect(fake.filters).toEqual([
      ['user_id', owner],
      ['week_start', '2026-10-12'],
      ['last_client_request_id', requestId],
    ]);
    // An empty read is inconclusive; the helper performs no mutation.
    expect(fake.builder.maybeSingle).toHaveBeenCalledTimes(1);
  });

  it('refuses to query another user with the current session', async () => {
    const fake = fakeClient({ firstUser: 'other-account' });
    await expect(findOwnSessionReceipt(fake.client, owner, requestId, 'planned')).rejects.toThrow(
      'session_receipt_account_changed',
    );
    expect(fake.from).not.toHaveBeenCalled();
  });

  it('rejects a rotated JWT of the SAME account after a session receipt read', async () => {
    const fake = fakeClient({ lastToken: 'new-credential-after-refresh' });
    await expect(
      findOwnSessionReceipt(fake.client, owner, requestId, 'spontaneous'),
    ).rejects.toThrow('session_receipt_account_changed');
    expect(fake.from).toHaveBeenCalledWith('sessions');
    expect(fake.getSession).toHaveBeenCalledTimes(2);
  });

  it('rejects a rotated JWT of the SAME account after a weekly receipt read', async () => {
    const fake = fakeClient({ lastToken: 'new-credential-after-refresh' });
    await expect(
      findOwnWeeklyReviewReceipt(fake.client, owner, requestId, '2026-10-12'),
    ).rejects.toThrow('review_receipt_account_changed');
    expect(fake.from).toHaveBeenCalledWith('weekly_reviews');
    expect(fake.getSession).toHaveBeenCalledTimes(2);
  });

  it('refuses to return a previous user response after account switch', async () => {
    const fake = fakeClient({ lastUser: 'other-account' });
    await expect(
      findOwnWeeklyReviewReceipt(fake.client, owner, requestId, '2026-10-12'),
    ).rejects.toThrow('review_receipt_account_changed');
    expect(fake.from).toHaveBeenCalledWith('weekly_reviews');
    expect(fake.getSession).toHaveBeenCalledTimes(2);
  });
});
