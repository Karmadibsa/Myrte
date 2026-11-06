import { describe, expect, it } from 'vitest';
import {
  canAcknowledgeExistingOfflineRequest,
  uncertainFallbackAction,
} from './uncertain-fallback-state';

describe('lost direct RPC response colliding with the offline queue', () => {
  it('never changes the active replay claim, even if its payload is identical', () => {
    expect(
      uncertainFallbackAction({
        status: 'syncing',
        dispatchAttempted: true,
        uncertainServerOutcome: false,
        lastError: undefined,
      }),
    ).toBe('collision');
    expect(
      uncertainFallbackAction({
        status: 'syncing',
        dispatchAttempted: true,
        uncertainServerOutcome: true,
        lastError: 'rpc_unconfirmed',
      }),
    ).toBe('collision');
  });

  it('does not turn an existing server conflict into an unconfirmed write', () => {
    expect(
      uncertainFallbackAction({
        status: 'conflict',
        dispatchAttempted: true,
        uncertainServerOutcome: false,
        lastError: 'conflict',
      }),
    ).toBe('collision');
  });

  it('quarantines a pending request so an uncertain response cannot cause a replay', () => {
    expect(
      uncertainFallbackAction({
        status: 'pending',
        dispatchAttempted: false,
        uncertainServerOutcome: false,
        lastError: undefined,
      }),
    ).toBe('quarantine');
    expect(
      uncertainFallbackAction({
        status: 'pending',
        dispatchAttempted: true,
        uncertainServerOutcome: true,
        lastError: 'network_error',
      }),
    ).toBe('quarantine');
  });

  it('quarantines a failed request whose direct-RPC outcome has become uncertain', () => {
    expect(
      uncertainFallbackAction({
        status: 'failed',
        dispatchAttempted: false,
        uncertainServerOutcome: false,
        lastError: 'network_error',
      }),
    ).toBe('quarantine');
    expect(
      uncertainFallbackAction({
        status: 'failed',
        dispatchAttempted: true,
        uncertainServerOutcome: undefined,
        lastError: 'rpc_unconfirmed',
      }),
    ).toBe('quarantine');
  });

  it('rejects an unknown status from corrupt or old browser storage', () => {
    expect(
      uncertainFallbackAction({
        status: 'unknown-status' as 'pending',
        dispatchAttempted: false,
        uncertainServerOutcome: undefined,
        lastError: undefined,
      }),
    ).toBe('collision');
  });

  it('leaves an already-protected exact request unchanged', () => {
    expect(
      uncertainFallbackAction({
        status: 'failed',
        dispatchAttempted: true,
        uncertainServerOutcome: true,
        lastError: 'rpc_unconfirmed',
      }),
    ).toBe('unchanged');
  });
});

describe('same idempotency UUID reused by an offline form', () => {
  const neverSent = {
    status: 'pending' as const,
    attemptCount: 0,
    dispatchAttempted: false,
    uncertainServerOutcome: false,
    lastError: undefined,
  };

  it('acknowledges only an unchanged request still known to be fully offline', () => {
    expect(canAcknowledgeExistingOfflineRequest(neverSent)).toBe(true);
  });

  it('does not acknowledge claimed or committed-but-uncertain requests as pending', () => {
    expect(
      canAcknowledgeExistingOfflineRequest({
        ...neverSent,
        status: 'syncing',
      }),
    ).toBe(false);
    expect(
      canAcknowledgeExistingOfflineRequest({
        ...neverSent,
        status: 'failed',
        attemptCount: 1,
        dispatchAttempted: true,
        uncertainServerOutcome: true,
        lastError: 'rpc_unconfirmed',
      }),
    ).toBe(false);
    expect(
      canAcknowledgeExistingOfflineRequest({
        ...neverSent,
        status: 'pending',
        dispatchAttempted: true,
      }),
    ).toBe(false);
    expect(
      canAcknowledgeExistingOfflineRequest({
        ...neverSent,
        status: 'pending',
        uncertainServerOutcome: true,
      }),
    ).toBe(false);
  });

  it('rejects conflicts, incomplete legacy flags and rows with retry history', () => {
    expect(
      canAcknowledgeExistingOfflineRequest({
        ...neverSent,
        status: 'conflict',
      }),
    ).toBe(false);
    expect(
      canAcknowledgeExistingOfflineRequest({
        ...neverSent,
        dispatchAttempted: undefined,
      }),
    ).toBe(false);
    expect(
      canAcknowledgeExistingOfflineRequest({
        ...neverSent,
        uncertainServerOutcome: undefined,
      }),
    ).toBe(false);
    expect(
      canAcknowledgeExistingOfflineRequest({
        ...neverSent,
        lastError: 'network_error',
      }),
    ).toBe(false);
    expect(
      canAcknowledgeExistingOfflineRequest({
        ...neverSent,
        attemptCount: 1,
      }),
    ).toBe(false);
  });
});
