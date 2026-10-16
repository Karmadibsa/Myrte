import { describe, expect, it } from 'vitest';
import { uncertainFallbackAction } from './uncertain-fallback-state';

describe('lost direct RPC response colliding with the offline queue', () => {
  it('never changes the active replay claim, even if its payload is identical', () => {
    expect(uncertainFallbackAction({
      status: 'syncing',
      dispatchAttempted: true,
      uncertainServerOutcome: false,
      lastError: undefined,
    })).toBe('collision');
    expect(uncertainFallbackAction({
      status: 'syncing',
      dispatchAttempted: true,
      uncertainServerOutcome: true,
      lastError: 'rpc_unconfirmed',
    })).toBe('collision');
  });

  it('does not turn an existing server conflict into an unconfirmed write', () => {
    expect(uncertainFallbackAction({
      status: 'conflict',
      dispatchAttempted: true,
      uncertainServerOutcome: false,
      lastError: 'conflict',
    })).toBe('collision');
  });

  it('quarantines a pending request so an uncertain response cannot cause a replay', () => {
    expect(uncertainFallbackAction({
      status: 'pending',
      dispatchAttempted: false,
      uncertainServerOutcome: false,
      lastError: undefined,
    })).toBe('quarantine');
    expect(uncertainFallbackAction({
      status: 'pending',
      dispatchAttempted: true,
      uncertainServerOutcome: true,
      lastError: 'network_error',
    })).toBe('quarantine');
  });

  it('quarantines a failed request whose direct-RPC outcome has become uncertain', () => {
    expect(uncertainFallbackAction({
      status: 'failed',
      dispatchAttempted: false,
      uncertainServerOutcome: false,
      lastError: 'network_error',
    })).toBe('quarantine');
    expect(uncertainFallbackAction({
      status: 'failed',
      dispatchAttempted: true,
      uncertainServerOutcome: undefined,
      lastError: 'rpc_unconfirmed',
    })).toBe('quarantine');
  });

  it('leaves an already-protected exact request unchanged', () => {
    expect(uncertainFallbackAction({
      status: 'failed',
      dispatchAttempted: true,
      uncertainServerOutcome: true,
      lastError: 'rpc_unconfirmed',
    })).toBe('unchanged');
  });
});
