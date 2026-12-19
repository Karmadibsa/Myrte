import { describe, expect, it } from 'vitest';
import {
  addEntry,
  clarityRate,
  closeMission,
  findabilityRate,
  createSession,
  LOG_CAP,
  mergeSessions,
  missionStats,
  parseSessions,
  sessionsToCsv,
  summarize,
  umuxLite,
  type TestSession,
} from './tracking';

const T0 = Date.parse('2026-12-15T10:00:00Z');
const base = (): TestSession =>
  createSession({
    tester: { firstName: 'Camille', email: '', researchConsent: true, recontactConsent: false },
    edition: 'public',
    device: { type: 'téléphone', width: 390, height: 844, standalone: true },
    now: T0,
    id: 'T-TEST',
  });

describe('suivi des sessions de test', () => {
  it('mesure temps, premier geste, gestes, zones inertes, indice et écrans d’une mission', () => {
    let s = base();
    s = addEntry(s, { kind: 'mission.start', mission: 'planb', what: 'Plan B' }, T0 + 10_000);
    s = addEntry(s, { kind: 'screen', mission: 'planb', what: 'Aujourd’hui' }, T0 + 10_000);
    s = addEntry(s, { kind: 'dead-click', mission: 'planb', what: 'Titre' }, T0 + 14_000);
    s = addEntry(s, { kind: 'hint', mission: 'planb', what: 'Indice' }, T0 + 20_000);
    s = addEntry(s, { kind: 'screen', mission: 'planb', what: 'Bilan' }, T0 + 22_000);
    s = addEntry(s, { kind: 'click', mission: 'planb', what: 'Pas ce soir' }, T0 + 30_000);
    const r = closeMission(s, { id: 'planb', title: 'Plan B' }, true, T0 + 40_000);
    expect(r).toMatchObject({
      success: true,
      seconds: 30,
      firstActionSeconds: 4,
      clicks: 2,
      deadClicks: 1,
      hintUsed: true,
      screens: ['Aujourd’hui', 'Bilan'],
    });
  });

  it('borne le journal sans perdre le démarrage', () => {
    let s = base();
    for (let i = 0; i < LOG_CAP + 50; i += 1) {
      s = addEntry(s, { kind: 'click', mission: null, what: `c${i}` }, T0 + i);
    }
    expect(s.log).toHaveLength(LOG_CAP);
    expect(s.log[0]?.kind).toBe('start');
    expect(s.log.at(-1)?.what).toBe(`c${LOG_CAP + 49}`);
  });

  it('calcule UMUX-Lite sur 100 et les synthèses', () => {
    expect(umuxLite(7, 7)).toBe(100);
    expect(umuxLite(1, 1)).toBe(0);
    expect(umuxLite(6, 5)).toBe(75);
    const s = {
      ...base(),
      missions: [
        { ...closeMission(base(), { id: 'a', title: 'A' }, true, T0), seq: 6 },
        { ...closeMission(base(), { id: 'b', title: 'B' }, false, T0), seq: 2 },
      ],
      final: { umuxNeeds: 6, umuxEasy: 5, liked: '', disliked: '', comment: '' },
    };
    expect(summarize(s)).toMatchObject({ successCount: 1, missionCount: 2, meanSeq: 4, umux: 75 });
    const stats = missionStats([s, s], [{ id: 'a', title: 'A' }]);
    expect(stats[0]).toMatchObject({ attempts: 2, successRate: 100, meanSeq: 6 });
  });

  it('exporte un CSV tableur et relit ses propres exports', () => {
    const s = {
      ...base(),
      missions: [closeMission(base(), { id: 'a', title: 'A' }, true, T0)],
      final: {
        umuxNeeds: 7,
        umuxEasy: 7,
        liked: 'Le « Plan B ; » clair',
        disliked: '',
        comment: '',
      },
    };
    const csv = sessionsToCsv([s]);
    expect(csv.startsWith('﻿Session;Prénom')).toBe(true);
    expect(csv).toContain('"Le « Plan B ; » clair"');
    expect(parseSessions(JSON.stringify({ sessions: [s] }))).toHaveLength(1);
    expect(parseSessions(JSON.stringify(s))[0]?.id).toBe('T-TEST');
    expect(parseSessions('{"foo":1}')).toHaveLength(0);
  });

  it('fusionne en gardant la version la plus avancée d’une session', () => {
    const early = base();
    const later = addEntry(early, { kind: 'click', mission: null, what: 'x' }, T0 + 1);
    expect(mergeSessions([early], [later])[0]?.log).toHaveLength(2);
    expect(mergeSessions([later], [early])[0]?.log).toHaveLength(2);
  });
});

describe('import des soumissions Netlify', () => {
  it('relit la session complète depuis un export CSV à virgules', async () => {
    const { parseCsv, sessionsFromNetlifyCsv } = await import('./tracking');
    const s = base();
    const json = JSON.stringify(s).replaceAll('"', '""');
    const csv = `name,session_json,email\r\n"Camille, test","${json}",\r\n`;
    expect(parseCsv(csv)[1]?.[0]).toBe('Camille, test');
    expect(sessionsFromNetlifyCsv(csv)[0]?.id).toBe('T-TEST');
    expect(sessionsFromNetlifyCsv('a;b\n1;2')).toHaveLength(0);
  });
});

describe('retour sur l’interface', () => {
  it('calcule la part de champs clairs parmi les champs essayés', () => {
    expect(clarityRate(undefined)).toBeNull();
    expect(
      clarityRate([
        { field: 'slider', clarity: 'clear', touched: true },
        { field: 'toggle', clarity: 'confusing', touched: true },
        { field: 'text', clarity: 'skipped', touched: false },
      ]),
    ).toBe(50);
  });
  it('calcule la part de repères trouvés au bon endroit', () => {
    expect(findabilityRate([])).toBeNull();
    expect(
      findabilityRate([
        { task: 'a', answer: 'today', expected: 'today', correct: true },
        { task: 'b', answer: 'unknown', expected: 'goals', correct: false },
        { task: 'c', answer: 'bilan', expected: 'bilan', correct: true },
      ]),
    ).toBe(67);
  });
});
