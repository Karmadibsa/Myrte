import { describe, expect, it } from 'vitest';
import { createInitialSessions } from '../data/cercle-axel-seed';
import { monthCard, sessionCard, shareFileName, weekCard } from './share-card';

const axel = createInitialSessions().filter((s) => s.personaId === 'axel');

describe('cartes à partager', () => {
  it('la carte d’une séance ne contient ni lieu ni ressenti', () => {
    const s = axel.find((x) => x.status === 'completed_as_planned');
    expect(s).toBeTruthy();
    const card = sessionCard(s!);
    expect(card.kind).toBe('session');
    expect(card.stats.length).toBeGreaterThan(0);
    expect(JSON.stringify(card)).not.toMatch(/feeling|ressenti|gps|lat/i);
  });
  it('la carte du mois compte les séances tenues et signale les séances sauvées', () => {
    const card = monthCard(axel, 4);
    expect(card.stats[0]?.value).toMatch(/^\d+\/16$/);
    expect(card.dots.length).toBeGreaterThan(0);
    expect(card.legend.length).toBeGreaterThan(0);
  });
  it('la carte d’une semaine porte son numéro', () => {
    expect(weekCard(axel, 2, 4).subtitle).toBe('Semaine 2 sur 4');
  });
  it('le nom de fichier est sans accent ni espace', () => {
    const name = shareFileName(weekCard(axel, 1, 4), 'story');
    expect(name).toMatch(/^myrte-semaine-[a-z0-9-]+-9x16\.png$/);
  });
});
