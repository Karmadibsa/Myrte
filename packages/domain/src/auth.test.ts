import { describe, expect, it } from 'vitest';
import { signInSchema, signUpSchema } from './auth';

describe('auth schemas', () => {
  it('normalizes surrounding email whitespace', () => {
    expect(signInSchema.parse({ email: '  test@example.org ', password: 'x' }).email).toBe(
      'test@example.org',
    );
  });

  it('requires a non-trivial signup password', () => {
    expect(() => signUpSchema.parse({ email: 'test@example.org', password: 'short' })).toThrow();
    expect(
      signUpSchema.parse({ email: 'test@example.org', password: 'long-enough-password' }).password,
    ).toBe('long-enough-password');
  });
});
