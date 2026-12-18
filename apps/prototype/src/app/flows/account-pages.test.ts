import { describe, expect, it } from 'vitest';
import { EMAILS, passwordProblems } from './AccountPages';

describe('pages de compte', () => {
  it('refuse un mot de passe trop court ou sans chiffre', () => {
    expect(passwordProblems('court', '')).toContain('12 caractères au minimum');
    expect(passwordProblems('MotdepasseSansChiffre', '')).toContain('un chiffre');
  });
  it('exige deux saisies identiques', () => {
    expect(passwordProblems('Motdepasse2026ok', 'autre')).toContain('les deux saisies identiques');
    expect(passwordProblems('Motdepasse2026ok', 'Motdepasse2026ok')).toEqual([]);
  });
  it('ne prévoit que les 4 e-mails du CDC, sans relance ni culpabilisation', () => {
    expect(EMAILS).toHaveLength(4);
    const text = EMAILS.flatMap((m) => [m.subject, ...m.body]).join(' ');
    expect(text).not.toMatch(/dernière chance|ne rate pas|tu as raté|streak/i);
  });
});
