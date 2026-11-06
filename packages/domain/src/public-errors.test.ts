import { describe, expect, it } from 'vitest';
import {
  classifyPublicError,
  publicErrorMessage,
  toPublicActionError,
  type PublicAction,
} from './public-errors';

const actions: PublicAction[] = [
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
];

describe('shared public error messages for Web and Admin', () => {
  it('classifies HTTP status returned as text or number', () => {
    expect(classifyPublicError({ status: '401' })).toBe('unauthorized');
    expect(classifyPublicError({ status: 403 })).toBe('forbidden');
    expect(classifyPublicError({ status: '409' })).toBe('conflict');
    expect(classifyPublicError({ status: '422' })).toBe('validation');
  });

  it('never passes an unknown backend error message through to users', () => {
    const secret = 'SYNTHETIC-API-SECRET-123';
    const raw = `SQL public.research_export failed: https://example.test/?token=${secret}`;
    for (const action of actions) {
      for (const error of [
        new Error(raw),
        { message: 'Failed to fetch ' + raw },
        { code: '42501', message: raw },
        { status: 401, message: raw },
        { status: 409, message: raw },
        null,
      ]) {
        const result = toPublicActionError(error, action);
        expect(result.message).not.toContain(secret);
        expect(result.message).not.toContain('public.research_export');
        expect(result.message).not.toContain('https://example.test');
        expect(result.message.length).toBeGreaterThan(20);
        expect([
          'network',
          'unauthorized',
          'forbidden',
          'conflict',
          'validation',
          'unknown',
        ]).toContain(result.code);
      }
    }
  });

  it('does not pretend a research export succeeded after an error', () => {
    expect(publicErrorMessage({ message: 'Server crashed' }, 'research_export')).toContain(
      'n’a pas été créé',
    );
  });

  it('does not reveal MFA internals or technical identifiers', () => {
    expect(
      publicErrorMessage({ code: '42501', message: 'factor id: FAKE-FACTOR' }, 'mfa'),
    ).not.toContain('FAKE-FACTOR');
  });
});
