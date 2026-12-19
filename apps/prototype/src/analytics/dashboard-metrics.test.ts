import { describe, expect, it } from 'vitest';
import { createInitialGoals, createInitialSessions } from '../data/cercle-axel-seed';
import {
  computeMetric,
  defaultMetricIds,
  MAX_METRICS,
  METRIC_CATALOG,
  sanitizeMetricIds,
} from './dashboard-metrics';

const goals = createInitialGoals().filter((g) => g.personaId === 'axel');
const sessions = createInitialSessions().filter((s) => s.personaId === 'axel');

describe('repères du tableau de bord', () => {
  it('propose 4 repères au plus, sans doublon, d’après les objectifs', () => {
    const ids = defaultMetricIds(goals);
    expect(ids.length).toBeLessThanOrEqual(MAX_METRICS);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('met la distance en avant pour un cap en kilomètres', () => {
    const run = goals.filter((g) => g.category === 'sport_cap' && /km/i.test(g.unit));
    if (run.length) expect(defaultMetricIds(run)).toContain('km');
  });
  it('sans objectif, commence par la régularité', () => {
    expect(defaultMetricIds([])[0]).toBe('regularity');
  });
  it('calcule chaque repère du catalogue sans erreur', () => {
    for (const m of METRIC_CATALOG) {
      const v = computeMetric(m.id, { sessions, goals, regularityPct: 80, savedCount: 3 });
      expect(v.value.length).toBeGreaterThan(0);
    }
  });
  it('nettoie un choix enregistré invalide', () => {
    expect(sanitizeMetricIds(['km', 'km', 'nope', 'saved'])).toEqual(['km', 'saved']);
    expect(sanitizeMetricIds('x')).toBeNull();
    expect(sanitizeMetricIds([])).toBeNull();
  });
});
