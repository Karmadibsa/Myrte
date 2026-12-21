import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { deleteMyAccount } from './auth';

function makeClient(rpcError: unknown = null) {
  const calls: string[] = [];
  const remove = vi.fn(() => {
    calls.push('remove');
    return Promise.resolve({ data: [], error: null });
  });
  const list = vi.fn(() =>
    Promise.resolve({ data: [{ name: 'a.webp' }, { name: 'b.webp' }], error: null }),
  );
  const client = {
    auth: { getSession: () => Promise.resolve({ data: { session: { user: { id: 'u1' } } } }) },
    storage: { from: () => ({ list, remove }) },
    rpc: vi.fn(() => {
      calls.push('rpc');
      return Promise.resolve({ data: null, error: rpcError });
    }),
  };
  return { client: client as unknown as SupabaseClient, list, remove, calls };
}

describe('deleteMyAccount', () => {
  it('erases the stored photos once the account is deleted', async () => {
    const { client, remove, calls } = makeClient();
    await deleteMyAccount(client, 'SUPPRIMER');
    expect(remove).toHaveBeenCalledWith(['u1/a.webp', 'u1/b.webp']);
    expect(calls).toEqual(['rpc', 'remove']);
  });

  it('keeps the photos when the account could not be deleted', async () => {
    const { client, remove } = makeClient({ message: 'boom' });
    const result = await deleteMyAccount(client, 'SUPPRIMER');
    expect(result.error).toBeTruthy();
    expect(remove).not.toHaveBeenCalled();
  });

  it('still deletes the account when storage is unavailable', async () => {
    const { client, list, remove } = makeClient();
    list.mockRejectedValueOnce(new Error('offline'));
    const result = await deleteMyAccount(client, 'SUPPRIMER');
    expect(result.error).toBeNull();
    expect(remove).not.toHaveBeenCalled();
  });
});
