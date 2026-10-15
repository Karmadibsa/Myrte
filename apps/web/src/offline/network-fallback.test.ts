import { describe, expect, it } from 'vitest';
import { isUncertainNetworkFailure } from './network-fallback';

describe('manual offline fallback eligibility', () => {
  it('offers rescue after an uncertain network transport failure', () => {
    expect(isUncertainNetworkFailure(new Error('Failed to fetch'))).toBe(true);
    expect(isUncertainNetworkFailure({ message: 'NetworkError when attempting to fetch resource.' })).toBe(true);
    expect(isUncertainNetworkFailure(new Error('Load failed'))).toBe(true);
  });

  it('does not treat validation, permissions or server conflicts as transport failures', () => {
    for (const error of [
      null, undefined, {}, { message: 'permission denied' },
      { message: 'client_request_id_reused_with_different_payload', code: '40001' },
      { message: 'invalid input syntax for type uuid' },
      { message: 'unauthorized' }, 500,
    ]) expect(isUncertainNetworkFailure(error)).toBe(false);
  });

  it('does not reinterpret arbitrary secret-containing backend messages as network errors', () => {
    expect(isUncertainNetworkFailure({
      message: 'SQL exception; internal token=SYNTHETIC-SECRET-123',
    })).toBe(false);
  });
});
