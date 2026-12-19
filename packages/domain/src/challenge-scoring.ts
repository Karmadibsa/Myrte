// Moteur de score des défis (CDC V2 §5.3), porté de la maquette.
// Règles : score rapporté au contrat personnel de chacun, plafonné à 110 % en
// coopératif et 115 % en duel ou équipe contre équipe ; aucune comparaison
// individuelle punitive ; détail nominatif réservé aux amis mutuels.

export const COOP_CAP_PCT = 110;
export const DUEL_CAP_PCT = 115;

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
  const cap = mode === 'coop' ? COOP_CAP_PCT : DUEL_CAP_PCT;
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
    const capped = members.map((m) => Math.min(DUEL_CAP_PCT, Math.max(0, m.currentEffortPct)));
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
  viewerId: string,
  mutualFriendIds: readonly string[],
  targetSessions = 200,
): FilteredCoopGlobalResult {
  const mutualSet = new Set(mutualFriendIds);
  const mutualFriendsBreakdown: (CoopContribution & { cappedPct: number })[] = [];
  let otherUsersCount = 0;
  let otherUsersSessions = 0;

  for (const item of contributions) {
    const cappedPct = Math.min(COOP_CAP_PCT, Math.max(0, item.effortPct));
    if (item.memberId === viewerId || mutualSet.has(item.memberId)) {
      mutualFriendsBreakdown.push({ ...item, cappedPct });
    } else {
      otherUsersCount += 1;
      otherUsersSessions += item.sessionsCount;
    }
  }

  const friendsSessions = mutualFriendsBreakdown.reduce((s, c) => s + c.sessionsCount, 0);
  const totalSessions = friendsSessions + otherUsersSessions;
  const collectivePct =
    targetSessions > 0
      ? Math.min(COOP_CAP_PCT, Math.round((totalSessions / targetSessions) * 100))
      : 0;

  return {
    mutualFriendsBreakdown,
    otherUsersCount,
    otherUsersSessions,
    totalSessions,
    targetSessions,
    collectivePct,
  };
}

export interface GeoPoint {
  lat: number;
  lon: number;
}

/** Distance à vol d'oiseau entre deux communes (haversine), en km arrondis. Même formule qu'en base. */
export function communeDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}
