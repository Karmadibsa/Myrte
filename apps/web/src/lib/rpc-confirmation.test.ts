import { describe, expect, it } from 'vitest';
import { confirmedRpcRow } from './rpc-confirmation';

const id = '11111111-1111-4111-8111-111111111111';

describe('confirmation of user-visible RPC saves', () => {
  it('accepts exactly one saved row, whether PostgREST returns an object or an array', () => {
    expect(confirmedRpcRow({ id, note: 'Test' })).toMatchObject({ id });
    expect(confirmedRpcRow([{ id }])).toMatchObject({ id });
  });

  it('rejects HTTP-200 bodies that do not prove a save occurred', () => {
    for (const bad of [
      null,
      undefined,
      false,
      '',
      [],
      [{ id }, { id }],
      { id: null },
      { id: 1 },
      { status: 'ok' },
      { id: 'not-a-uuid' },
      [{ id: '' }],
    ])
      expect(confirmedRpcRow(bad)).toBeNull();
  });
});
