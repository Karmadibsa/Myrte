import { describe, expect, it } from 'vitest';
import { changeLabel } from './change-label';
import { profileProblem } from './profile-problem';

const valid = { displayName: 'Sam', socialHandle: '', min: '1', normal: '3', reviewTime: null };

describe('profileProblem', () => {
  it('accepte un profil complet, avec ou sans identifiant', () => {
    expect(profileProblem(valid)).toBeNull();
    expect(profileProblem({ ...valid, socialHandle: ' Sam_54 ', reviewTime: '18:00' })).toBeNull();
  });

  it('désigne le volet qui contient l’erreur', () => {
    expect(profileProblem({ ...valid, displayName: '  ' })?.tab).toBe('me');
    expect(profileProblem({ ...valid, socialHandle: 'é!' })?.tab).toBe('me');
    expect(profileProblem({ ...valid, min: '' })?.tab).toBe('pace');
    expect(profileProblem({ ...valid, normal: '22' })?.tab).toBe('pace');
    expect(profileProblem({ ...valid, min: '4' })?.message).toContain('ne peut pas dépasser');
    expect(profileProblem({ ...valid, reviewTime: '' })?.tab).toBe('pace');
  });
});

describe('changeLabel', () => {
  it('traduit les champs connus et reste lisible pour les autres', () => {
    expect(changeLabel('normal_sessions_per_week')).toBe('Rythme normal');
    expect(changeLabel('inconnu')).toBe('Repère modifié');
  });
});
