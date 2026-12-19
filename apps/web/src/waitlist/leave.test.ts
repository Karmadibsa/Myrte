import { describe, expect, it, vi } from 'vitest';
import { leaveWaitlist, readLeaveToken } from './leave';

const TOKEN = '3f2b8c1e-5a4d-4e6f-9b7a-0c1d2e3f4a5b';

describe('readLeaveToken', () => {
  it('lit le jeton du fragment', () => {
    expect(readLeaveToken(`#token=${TOKEN}`)).toBe(TOKEN);
    expect(readLeaveToken(`token=${TOKEN.toUpperCase()}`)).toBe(TOKEN);
  });

  it('refuse tout ce qui n’est pas un UUID', () => {
    expect(readLeaveToken('')).toBeNull();
    expect(readLeaveToken('#token=abc')).toBeNull();
    expect(readLeaveToken(`#autre=${TOKEN}`)).toBeNull();
    expect(readLeaveToken(`#token=${TOKEN}0`)).toBeNull();
  });
});

describe('leaveWaitlist', () => {
  const client = (result: { data: unknown; error: unknown }) => ({
    functions: { invoke: vi.fn().mockResolvedValue(result) },
  });

  it('confirme quand la fonction répond ok', async () => {
    const c = client({ data: { ok: true }, error: null });
    expect(await leaveWaitlist(c, TOKEN)).toBe('left');
    expect(c.functions.invoke).toHaveBeenCalledWith('waitlist', {
      body: { action: 'leave', token: TOKEN },
    });
  });

  it('distingue un jeton refusé d’un service indisponible', async () => {
    expect(
      await leaveWaitlist(client({ data: null, error: { context: { status: 400 } } }), TOKEN),
    ).toBe('invalid');
    expect(
      await leaveWaitlist(client({ data: null, error: { context: { status: 500 } } }), TOKEN),
    ).toBe('unavailable');
    expect(await leaveWaitlist(client({ data: {}, error: null }), TOKEN)).toBe('unavailable');
  });

  it('ne lève jamais d’exception', async () => {
    const c = { functions: { invoke: vi.fn().mockRejectedValue(new Error('réseau')) } };
    expect(await leaveWaitlist(c, TOKEN)).toBe('unavailable');
  });
});
