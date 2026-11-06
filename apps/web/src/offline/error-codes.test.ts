import { describe, expect, it } from 'vitest';
import { normalizeStoredOfflineError, offlineErrorCodes } from './error-codes';

describe('privacy-safe migration of previously stored offline errors', () => {
  it('preserves the fixed safe codes without changing retry semantics', () => {
    for (const code of offlineErrorCodes) {
      expect(normalizeStoredOfflineError(code)).toBe(code);
    }
  });

  it('converts legacy transport failures into a retryable diagnostic', () => {
    for (const oldMessage of [
      'Failed to fetch',
      'NetworkError: network request failed',
      'Load failed',
      'FetchError: https://example.test',
    ]) {
      expect(normalizeStoredOfflineError(oldMessage)).toBe('network_error');
    }
  });

  it('never persists old SQL, token or backend details', () => {
    const secret = 'SYNTHETIC-SECRET-DO-NOT-STORE-123';
    const raw = `Postgres SQL failed on public.profiles: https://example.test?token=${secret}`;
    const normalized = normalizeStoredOfflineError(raw);
    expect(normalized).toBe('offline_mutation_replay_failed');
    expect(normalized).not.toContain(secret);
    expect(normalized).not.toContain('public.profiles');
  });

  it('does not fail on malformed records', () => {
    for (const value of [undefined, null, {}, 22, '', []]) {
      expect(normalizeStoredOfflineError(value)).toBeUndefined();
    }
  });

  it('does not classify an old permission error as retriable', () => {
    expect(normalizeStoredOfflineError('permission denied for relation users')).toBe(
      'offline_mutation_replay_failed',
    );
  });
});
