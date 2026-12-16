import type { SportId } from '../data/cercle-axel-seed';

export type LorraineCity = 'Lunéville' | 'Nancy' | 'Toul' | 'Baccarat' | 'Saint-Dié' | 'Épinal';

export const LORRAINE_CITIES: readonly LorraineCity[] = [
  'Lunéville',
  'Nancy',
  'Toul',
  'Baccarat',
  'Saint-Dié',
  'Épinal',
];

const CITY_COORDS_KM: Record<LorraineCity, { x: number; y: number }> = {
  Lunéville: { x: 28, y: -12 },
  Nancy: { x: 0, y: 0 },
  Toul: { x: -22, y: 1 },
  Baccarat: { x: 46, y: -24 },
  'Saint-Dié': { x: 64, y: -38 },
  Épinal: { x: 22, y: -58 },
};

export interface RelativeEffortResult {
  rawPct: number;
  cappedPct: number;
  cap: number;
}

export function computeRelativeEffortPct(
  actual: number,
  target: number,
  mode: 'coop' | 'duel',
): RelativeEffortResult {
  const cap = mode === 'coop' ? 110 : 115;
  if (target <= 0 || actual <= 0) {
    return { rawPct: 0, cappedPct: 0, cap };
  }
  const rawPct = Math.round((actual / target) * 100);
  return {
    rawPct,
    cappedPct: Math.min(cap, Math.max(0, rawPct)),
    cap,
  };
}

export interface ConsistencyMember {
  id: string;
  name: string;
  completedTokens: number;
  totalTokens: number;
}

export interface ConsistencyRelayResult {
  memberPcts: { id: string; name: string; pct: number }[];
  averagePct: number;
}

export function computeConsistencyRelayScore(
  members: readonly ConsistencyMember[],
): ConsistencyRelayResult {
  if (members.length === 0) {
    return { memberPcts: [], averagePct: 0 };
  }
  const memberPcts = members.map((m) => ({
    id: m.id,
    name: m.name,
    pct:
      m.totalTokens > 0 ? Math.min(100, Math.round((m.completedTokens / m.totalTokens) * 100)) : 0,
  }));
  const sum = memberPcts.reduce((acc, m) => acc + m.pct, 0);
  return {
    memberPcts,
    averagePct: Math.round(sum / memberPcts.length),
  };
}

export interface BingoCell {
  id: string;
  label: string;
  hint: string;
  completed: boolean;
}

export interface BingoSummary {
  completedCount: number;
  totalCount: number;
  pct: number;
}

export function computeBingoProgress(cells: readonly BingoCell[]): BingoSummary {
  const totalCount = cells.length;
  const completedCount = cells.filter((c) => c.completed).length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  return { completedCount, totalCount, pct };
}

export interface TeamParticipant {
  id: string;
  name: string;
  rhythmSessions: number;
  currentEffortPct: number;
}

export interface DispatchedTeam {
  teamId: string;
  teamName: string;
  members: TeamParticipant[];
  meanCappedPct: number;
}

export function dispatchBalancedTeams(
  participants: readonly TeamParticipant[],
  teamCount = 2,
): DispatchedTeam[] {
  const count = Math.max(2, teamCount);
  const sorted = participants.toSorted((a, b) => b.rhythmSessions - a.rhythmSessions);
  const buckets: TeamParticipant[][] = Array.from({ length: count }, () => []);

  sorted.forEach((p, idx) => {
    const cycle = Math.floor(idx / count);
    const pos = cycle % 2 === 0 ? idx % count : count - 1 - (idx % count);
    buckets[pos]?.push(p);
  });

  return buckets.map((members, idx) => {
    const capped = members.map((m) => Math.min(115, Math.max(0, m.currentEffortPct)));
    const mean =
      capped.length > 0 ? Math.round(capped.reduce((sum, val) => sum + val, 0) / capped.length) : 0;
    return {
      teamId: `team-${idx + 1}`,
      teamName: `Équipe ${idx + 1}`,
      members,
      meanCappedPct: mean,
    };
  });
}

export interface CoopContribution {
  memberId: string;
  name: string;
  sessionsCount: number;
  effortPct: number;
}

export interface FilteredCoopGlobalResult {
  mutualFriendsBreakdown: (CoopContribution & { cappedPct: number })[];
  otherUsersCount: number;
  otherUsersSessions: number;
  totalSessions: number;
  targetSessions: number;
  collectivePct: number;
}

export function filterCoopGlobalVisibility(
  contributions: readonly CoopContribution[],
  mutualFriendIds: readonly string[],
  targetSessions = 200,
): FilteredCoopGlobalResult {
  const mutualSet = new Set(mutualFriendIds);
  const mutualFriendsBreakdown: (CoopContribution & { cappedPct: number })[] = [];
  let otherUsersCount = 0;
  let otherUsersSessions = 0;

  for (const item of contributions) {
    const cappedPct = Math.min(110, Math.max(0, item.effortPct));
    if (item.memberId === 'self' || item.memberId === 'axel' || mutualSet.has(item.memberId)) {
      mutualFriendsBreakdown.push({ ...item, cappedPct });
    } else {
      otherUsersCount += 1;
      otherUsersSessions += item.sessionsCount;
    }
  }

  const friendsSessions = mutualFriendsBreakdown.reduce((s, c) => s + c.sessionsCount, 0);
  const totalSessions = friendsSessions + otherUsersSessions;
  const collectivePct =
    targetSessions > 0 ? Math.min(110, Math.round((totalSessions / targetSessions) * 100)) : 0;

  return {
    mutualFriendsBreakdown,
    otherUsersCount,
    otherUsersSessions,
    totalSessions,
    targetSessions,
    collectivePct,
  };
}

export interface LocalOuting {
  id: string;
  title: string;
  city: LorraineCity;
  dayLabel: string;
  fixedTime: string;
  sportId: SportId;
  sportLabel: string;
  minutes: number;
  km: number;
  organizer: string;
  participantsCount: number;
}

export function computeCityDistanceKm(a: LorraineCity, b: LorraineCity): number {
  if (a === b) return 0;
  const ca = CITY_COORDS_KM[a];
  const cb = CITY_COORDS_KM[b];
  return Math.round(Math.hypot(ca.x - cb.x, ca.y - cb.y));
}

export function filterOutingsByCityAndRadius(
  outings: readonly LocalOuting[],
  selectedCity: LorraineCity,
  maxRadiusKm: number,
): (LocalOuting & { distanceFromCityKm: number })[] {
  return outings
    .map((outing) => ({
      ...outing,
      distanceFromCityKm: computeCityDistanceKm(selectedCity, outing.city),
    }))
    .filter((o) => o.distanceFromCityKm <= maxRadiusKm)
    .sort((a, b) => a.distanceFromCityKm - b.distanceFromCityKm);
}
