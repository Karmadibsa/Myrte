import { describe, expect, it } from 'vitest';
import { classifyPublicError, toPublicActionError } from './user-errors';

describe('public-facing error classification', () => {
  it('recognizes local connectivity failures without exposing raw errors', () => {
    expect(classifyPublicError(new TypeError('Failed to fetch'))).toBe('network');
    expect(
      toPublicActionError(
        { message: 'NetworkError when attempting to fetch resource.' },
        'onboarding',
      ),
    ).toMatchObject({ code: 'network' });
  });

  it('uses stable codes for permission, session, conflict and validation', () => {
    expect(classifyPublicError({ status: 401, message: 'JWT: synthetic-token' })).toBe(
      'unauthorized',
    );
    expect(classifyPublicError({ code: '42501', message: 'permission denied for relation' })).toBe(
      'forbidden',
    );
    expect(classifyPublicError({ code: '40001', message: 'serialization_failure' })).toBe(
      'conflict',
    );
    expect(classifyPublicError({ code: '23514', message: 'sensitive check name' })).toBe(
      'validation',
    );
  });

  it('handles malformed and unknown failures without crashing', () => {
    for (const input of [null, undefined, 42, '', { code: 42, status: {}, message: [] }]) {
      expect(toPublicActionError(input, 'data_export').code).toBe('unknown');
    }
  });

  it('never returns a fake server secret, SQL details or raw URL', () => {
    const secret = 'super-secret-SYNTHETIC-KEY';
    const raw = `SQL on public.profiles: https://api.example.test?token=${secret}`;
    for (const action of ['onboarding', 'activity_catalog', 'data_export'] as const) {
      for (const error of [
        { message: raw },
        { status: 401, message: raw },
        { code: '42501', message: raw },
        { code: '40001', message: raw },
        { message: 'Failed to fetch: ' + raw },
      ]) {
        const safe = toPublicActionError(error, action);
        expect(safe.message).not.toContain(secret);
        expect(safe.message).not.toContain('public.profiles');
        expect(safe.message).not.toContain('api.example.test');
        expect(safe.message).not.toEqual(raw);
      }
    }
  });

  it('does not claim that an export was created after failure', () => {
    expect(toPublicActionError(new Error('unknown'), 'data_export').message).toContain(
      'n’a pas été créé',
    );
  });
  it('normalizes numeric HTTP status strings from external SDKs', () => {
    expect(classifyPublicError({ status: '401', message: 'private credential' })).toBe(
      'unauthorized',
    );
    expect(classifyPublicError({ status: '403', message: 'private relation' })).toBe('forbidden');
    expect(classifyPublicError({ status: '409', message: 'private conflict data' })).toBe(
      'conflict',
    );
    expect(classifyPublicError({ status: '422', message: 'private input' })).toBe('validation');
    expect(classifyPublicError({ status: '4010', message: 'bad status' })).toBe('unknown');
  });

  it('never publishes a raw backend message for any supported user action', () => {
    const actions = [
      'onboarding',
      'activity_catalog',
      'data_export',
      'profile',
      'activities',
      'privacy',
      'notifications',
      'session',
      'weekly_review',
      'study',
      'social',
      'history',
      'trends',
      'home',
      'administration',
      'research_export',
      'mfa',
    ] as const;
    const canary = 'PRIVATE_SYNTHETIC_ACCESS_TOKEN_123';
    const serverError = { code: '42501', message: `SQL denied: ${canary}` };
    for (const action of actions) {
      const result = toPublicActionError(serverError, action);
      expect(result.code).toBe('forbidden');
      expect(result.message).not.toContain(canary);
      expect(result.message).not.toContain('SQL');
      expect(result.message).toContain('autorisation');
    }
  });
});
