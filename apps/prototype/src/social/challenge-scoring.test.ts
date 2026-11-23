import { describe, expect, it } from 'vitest';
import {
  computeBingoProgress,
  computeCityDistanceKm,
  computeConsistencyRelayScore,
  computeRelativeEffortPct,
  dispatchBalancedTeams,
  filterCoopGlobalVisibility,
  filterOutingsByCityAndRadius,
  type LocalOuting,
} from './challenge-scoring';

describe('challenge-scoring (H2 balanced & privacy rules)', () => {
  it('enforces 110% coop cap and 115% duel cap on relative weighted effort', () => {
    // 25 km for Axel (target 25 km) vs 50 km for Prisca (target 50 km) = identical 100%
    expect(computeRelativeEffortPct(25, 25, 'coop')).toEqual({
      rawPct: 100,
      cappedPct: 100,
      cap: 110,
    });
    expect(computeRelativeEffortPct(50, 50, 'coop')).toEqual({
      rawPct: 100,
      cappedPct: 100,
      cap: 110,
    });

    // Over-volume volume race is capped at 110% in coop and 115% in duel
    expect(computeRelativeEffortPct(38, 25, 'coop')).toEqual({
      rawPct: 152,
      cappedPct: 110,
      cap: 110,
    });
    expect(computeRelativeEffortPct(38, 25, 'duel')).toEqual({
      rawPct: 152,
      cappedPct: 115,
      cap: 115,
    });
  });

  it('computes consistency relay token averages accurately across differing rhythms', () => {
    const res = computeConsistencyRelayScore([
      { id: 'axel', name: 'Axel', completedTokens: 4, totalTokens: 4 },
      { id: 'stephane', name: 'Stéphane', completedTokens: 2, totalTokens: 2 },
    ]);
    expect(res.averagePct).toBe(100);
    expect(res.memberPcts.every((m) => m.pct === 100)).toBe(true);
  });

  it('computes Bingo 5/5 progress even with 2 sessions/week dimension pairing', () => {
    const progress = computeBingoProgress([
      { id: '1', label: 'Endurance EF', hint: 'Séance 1', completed: true },
      { id: '2', label: 'Renforcement', hint: 'Séance 2', completed: true },
      { id: '3', label: 'Plaisir / Variété', hint: 'Séance 2 (2e dim.)', completed: true },
      { id: '4', label: 'Sortie Sociale', hint: 'Séance 1 (2e dim.)', completed: true },
      { id: '5', label: 'Récup + Encourager ami', hint: 'Jour repos + boost', completed: true },
    ]);
    expect(progress).toEqual({ completedCount: 5, totalCount: 5, pct: 100 });
  });

  it('dispatches balanced teams using snake seeding and caps team score at 115%', () => {
    const teams = dispatchBalancedTeams(
      [
        { id: 'axel', name: 'Axel', rhythmSessions: 4, currentEffortPct: 100 },
        { id: 'william', name: 'William', rhythmSessions: 3, currentEffortPct: 140 },
        { id: 'prisca', name: 'Prisca', rhythmSessions: 3, currentEffortPct: 100 },
        { id: 'stephane', name: 'Stéphane', rhythmSessions: 2, currentEffortPct: 90 },
      ],
      2,
    );
    expect(teams).toHaveLength(2);
    expect(teams[0]!.members).toHaveLength(2);
    expect(teams[1]!.members).toHaveLength(2);
    // Team means never exceed 115% cap
    expect(teams[0]!.meanCappedPct).toBeLessThanOrEqual(115);
    expect(teams[1]!.meanCappedPct).toBeLessThanOrEqual(115);
  });

  it('shows nominative details ONLY for mutual friends and anonymous aggregate for non-friends in Pierre à l edifice', () => {
    const filtered = filterCoopGlobalVisibility(
      [
        { memberId: 'axel', name: 'Axel M.', sessionsCount: 13, effortPct: 130 },
        { memberId: 'prisca', name: 'Prisca B.', sessionsCount: 9, effortPct: 100 },
        { memberId: 'stranger-1', name: 'Inconnu Privé', sessionsCount: 12, effortPct: 120 },
      ],
      ['prisca'],
      100,
    );

    expect(filtered.mutualFriendsBreakdown.map((f) => f.memberId)).toEqual(['axel', 'prisca']);
    expect(filtered.mutualFriendsBreakdown[0]!.cappedPct).toBe(110);
    expect(filtered.otherUsersCount).toBe(1);
    expect(filtered.otherUsersSessions).toBe(12);
    expect(JSON.stringify(filtered.mutualFriendsBreakdown)).not.toContain('Inconnu Privé');
  });

  it('filters local outings strictly by manual city + radius km with zero GPS', () => {
    const outings: LocalOuting[] = [
      {
        id: 'o1',
        title: 'Blablarun Lunéville',
        city: 'Lunéville',
        dayLabel: 'Mercredi',
        fixedTime: '18:30',
        sportId: 'running',
        sportLabel: 'Course à pied',
        minutes: 45,
        km: 7,
        organizer: 'Lun&Run',
        participantsCount: 9,
      },
      {
        id: 'o2',
        title: 'Sortie Pépinière Nancy',
        city: 'Nancy',
        dayLabel: 'Samedi',
        fixedTime: '10:00',
        sportId: 'running',
        sportLabel: 'Course à pied',
        minutes: 40,
        km: 6,
        organizer: 'Marie L.',
        participantsCount: 5,
      },
      {
        id: 'o3',
        title: 'Rando Épinal',
        city: 'Épinal',
        dayLabel: 'Dimanche',
        fixedTime: '09:30',
        sportId: 'walking',
        sportLabel: 'Marche active',
        minutes: 75,
        km: 8,
        organizer: 'Collectif 88',
        participantsCount: 6,
      },
    ];

    expect(computeCityDistanceKm('Lunéville', 'Lunéville')).toBe(0);
    const nearLuneville = filterOutingsByCityAndRadius(outings, 'Lunéville', 15);
    expect(nearLuneville.map((o) => o.id)).toEqual(['o1']);

    const within35Km = filterOutingsByCityAndRadius(outings, 'Lunéville', 35);
    expect(within35Km.map((o) => o.id)).toEqual(['o1', 'o2']);
  });
});
