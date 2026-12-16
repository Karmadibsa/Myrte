import { describe, expect, it } from 'vitest';
import { createInitialPrototypeStore } from '../state/prototype-store';
import { FICTION_NAMES, fictionText, fictionalize } from './fiction';

describe('version test : distribution fictive', () => {
  it('remplace les prénoms entiers, pas les fragments ni les identifiants', () => {
    expect(fictionText('Prisca, Thomas et Axel M. vont au Blablarun')).toBe(
      'Inès, Adrien et Léo M. vont au Run Club',
    );
    expect(fictionText('axelEffortKm Axelle Lun&Run')).toBe('axelEffortKm Axelle Run&Co');
  });

  it("ne laisse aucun prénom réel dans le jeu de données de l'application", () => {
    const json = JSON.stringify(fictionalize(createInitialPrototypeStore()));
    for (const real of Object.keys(FICTION_NAMES)) {
      expect(json).not.toMatch(new RegExp(`(?<![\\p{L}])${real}(?![\\p{L}])`, 'u'));
    }
  });

  it('garde les identifiants internes intacts', () => {
    const s = fictionalize(createInitialPrototypeStore());
    expect(s.sessions.some((x) => x.personaId === 'axel')).toBe(true);
    expect(Object.keys(s.profileOverrides)).toContain('prisca');
  });
});
