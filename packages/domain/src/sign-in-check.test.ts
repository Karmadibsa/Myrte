import { describe, expect, it } from 'vitest';
import { emailSchema, signInSchema } from './auth';
import { isEmailAddress, signInProblem } from './sign-in-check';

const EMAILS = [
  'ptest01@myrte.local',
  'a@b.fr',
  "o'neil+sport@mail.example.com",
  'prenom.nom@sous-domaine.exemple.fr',
  '',
  'sans-arobase',
  'a@b',
  'a b@c.fr',
  '.a@b.fr',
  'a.@b.fr',
  'a..b@c.fr',
  'a@-b.fr',
  'a@b.f',
  'é@b.fr',
  'a@b@c.fr',
  `${'a'.repeat(250)}@b.fr`,
];

describe('signInProblem', () => {
  it('donne le même verdict que signInSchema', () => {
    for (const email of EMAILS)
      for (const password of ['', 'x', 'x'.repeat(128), 'x'.repeat(129)])
        expect(signInProblem(email, password) === null, `${email} / ${password.length}`).toBe(
          signInSchema.safeParse({ email, password }).success,
        );
  });

  it('juge les adresses comme emailSchema', () => {
    for (const email of [...EMAILS, ' a@b.fr '])
      expect(isEmailAddress(email), email).toBe(emailSchema.safeParse(email).success);
  });

  it('signale l’adresse avant le mot de passe', () => {
    expect(signInProblem('', '')).toBe('email');
    expect(signInProblem('a@b.fr', '')).toBe('password');
  });
});
