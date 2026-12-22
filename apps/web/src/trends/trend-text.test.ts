import { describe, expect, it } from 'vitest';
import { planningLabel, trendBasis, trendSentence } from './trend-text';

describe('texte des tendances', () => {
  it('cite la raison choisie par la personne', () => {
    expect(
      trendSentence(
        'Trop fatigué a été indiqué comme raison principale 3 fois sur les 6 dernières semaines.',
      ),
    ).toBe(
      '« Trop fatigué » a été indiqué comme raison principale 3 fois sur les 6 dernières semaines.',
    );
  });

  it('laisse les autres phrases intactes', () => {
    const statement = 'Les séances du mardi ont été déplacées 4 fois.';
    expect(trendSentence(statement)).toBe(statement);
  });

  it('dit sur combien de séances repose le constat', () => {
    expect(trendBasis(3, 8)).toBe('Observé 3 fois sur 8. ');
    expect(trendBasis(3, null)).toBe('Observé 3 fois. ');
    expect(trendBasis(null, null)).toBe('');
  });

  it('ne montre jamais une valeur technique', () => {
    expect(planningLabel('rescheduled')).toBe('déplacée');
    expect(planningLabel('created')).toBeNull();
  });
});
