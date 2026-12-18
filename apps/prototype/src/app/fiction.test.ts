import { describe, expect, it } from 'vitest';
import { createInitialPrototypeStore } from '../state/prototype-store';
import { FICTION_ENABLED, FICTION_NAMES, fictionText, fictionalize, replaceNames } from './fiction';

describe('version test : prénoms', () => {
  it('garde les vrais prénoms tant que le remplacement est désactivé (décision d’Axel)', () => {
    expect(FICTION_ENABLED).toBe(false);
    expect(fictionText('Prisca et Axel au Blablarun')).toBe('Prisca et Axel au Blablarun');
    const s = createInitialPrototypeStore();
    expect(fictionalize(s)).toBe(s);
  });

  it('remplace les prénoms entiers, pas les fragments ni les identifiants', () => {
    expect(replaceNames('Prisca, Thomas et Axel M. vont au Blablarun')).toBe(
      'Inès, Adrien et Léo M. vont au Run Club',
    );
    expect(replaceNames('axelEffortKm Axelle Lun&Run')).toBe('axelEffortKm Axelle Run&Co');
  });

  it("ne laisse aucun prénom réel dans le jeu de données de l'application", () => {
    const json = replaceNames(JSON.stringify(createInitialPrototypeStore()));
    for (const real of Object.keys(FICTION_NAMES)) {
      expect(json).not.toMatch(new RegExp(`(?<![\\p{L}])${real}(?![\\p{L}])`, 'u'));
    }
  });

  it('garde les identifiants internes intacts', () => {
    const s = JSON.parse(replaceNames(JSON.stringify(createInitialPrototypeStore()))) as ReturnType<
      typeof createInitialPrototypeStore
    >;
    expect(s.sessions.some((x) => x.personaId === 'axel')).toBe(true);
    expect(Object.keys(s.profileOverrides)).toContain('prisca');
  });
});
