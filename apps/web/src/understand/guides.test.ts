import { describe, expect, it } from 'vitest';
import { GUIDES, guidesFor } from './guides';

const ids = (label: string | null) => guidesFor(label).map((guide) => guide.id);

describe('guidesFor', () => {
  it('met la fiche du sport en premier, puis celles de tous les sports', () => {
    expect(ids('Course')).toEqual([
      'easy_run',
      'intervals',
      'long_run',
      'strength',
      'progressivity',
    ]);
    expect(ids('Marche / randonnée')[0]).toBe('walking');
    expect(ids('Vélo')[0]).toBe('cycling');
    expect(ids('Natation')[0]).toBe('swimming');
    expect(ids('Renforcement / musculation')[0]).toBe('strength');
  });

  it('ne confond pas « cours collectif » avec la course à pied', () => {
    expect(ids('Fitness / cours collectif')).toEqual(['progressivity', 'strength']);
  });

  it('propose toujours une fiche, même pour une activité personnelle ou inconnue', () => {
    expect(ids('Escalade')).toEqual(['progressivity', 'strength']);
    expect(ids(null)).toEqual(['progressivity', 'strength']);
  });

  it('remplit chaque partie de chaque fiche', () => {
    for (const guide of Object.values(GUIDES))
      for (const text of Object.values(guide)) expect(text.length).toBeGreaterThan(3);
  });
});
