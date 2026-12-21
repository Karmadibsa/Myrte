import { describe, expect, it } from 'vitest';
import { computeSankeyFlows } from '../analytics/bilan-metrics';
import { resolveMemberAvatarUrl } from './member-avatars';
import { createInitialSessions, type ActivePersonaId } from './cercle-axel-seed';

type SeededPersonaId = Extract<ActivePersonaId, 'axel' | 'prisca' | 'stephane'>;
const ACTIVE_PERSONAS: readonly SeededPersonaId[] = ['axel', 'prisca', 'stephane'];

describe('cercle-axel-seed coherence', () => {
  it('provides full S1-S4 sessions and a session today for every persona', () => {
    const sessions = createInitialSessions();

    for (const persona of ACTIVE_PERSONAS) {
      const pSessions = sessions.filter((s) => s.personaId === persona);
      const weeks = new Set(pSessions.map((s) => s.weekIndex));
      expect(weeks).toEqual(new Set([1, 2, 3, 4]));

      const todaySessions = pSessions.filter((s) => s.isToday && s.weekIndex === 4);
      expect(todaySessions.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('plans 16, 12 and 8 sessions in the initial four-week contract', () => {
    const planned = (persona: SeededPersonaId): number =>
      createInitialSessions().filter((s) => s.personaId === persona && s.inInitialContract).length;
    expect(ACTIVE_PERSONAS.map(planned)).toEqual([16, 12, 8]);
  });

  it('conserves Sankey flow totals across planned, obstacle breakdown, and outcomes per persona', () => {
    const sessions = createInitialSessions();

    for (const persona of ACTIVE_PERSONAS) {
      const pSessions = sessions.filter((s) => s.personaId === persona);
      const flow = computeSankeyFlows(pSessions);
      const outcomeSum =
        flow.outcomes.maintained.count +
        flow.outcomes.plan_b_rescheduled.count +
        flow.outcomes.adapted.count +
        flow.outcomes.rest.count +
        flow.outcomes.cancelled.count;

      expect(flow.initialPlannedCount + flow.bonusCount).toBe(outcomeSum);
      expect(flow.normalSlotCount + flow.obstacleSlotCount).toBe(outcomeSum);
      const breakdownSum = Object.values(flow.obstacleBreakdown).reduce((sum, n) => sum + n, 0);
      expect(breakdownSum).toBe(flow.obstacleSlotCount);
    }
  });

  it('resolves the 9 confirmed member profile photos and falls back cleanly for others', () => {
    expect(resolveMemberAvatarUrl('axel', 'Axel M.')).toBe('/avatars/axel.webp');
    expect(resolveMemberAvatarUrl('stephane', 'Stéphane S.')).toBe('/avatars/stephane.webp');
    expect(resolveMemberAvatarUrl(undefined, 'Marie R.')).toBe('/avatars/marie.webp');
    expect(resolveMemberAvatarUrl('william', 'William M.')).toBe('/avatars/william.webp');
    expect(resolveMemberAvatarUrl('florian', 'Florian M.')).toBe('/avatars/florian.webp');
    expect(resolveMemberAvatarUrl('matis', 'Matis C.')).toBe('/avatars/matis.webp');
    expect(resolveMemberAvatarUrl('thomas', 'Thomas M.')).toBe('/avatars/thomas.webp');
    expect(resolveMemberAvatarUrl('vincent', 'Vincent D.')).toBe('/avatars/vincent.webp');
    expect(resolveMemberAvatarUrl('prisca', 'Prisca M.')).toBe('/avatars/prisca.webp');
    expect(resolveMemberAvatarUrl('oceane', 'Océane')).toBeUndefined();
    expect(resolveMemberAvatarUrl('maellia', 'Maëllia M.')).toBeUndefined();
  });

  it('keeps demo data free of personal emails or clinical diagnosis terms', () => {
    const serialized = JSON.stringify(createInitialSessions()).toLowerCase();
    expect(serialized).not.toContain('@');
    expect(serialized).not.toContain('diagnostic');
    expect(serialized).not.toContain('pathologie');
    expect(serialized).not.toContain('ordonnance');
  });
});
