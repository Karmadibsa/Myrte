import type { TeamPlace } from '@myrte/database';

export type TeamMember = {
  user_id: string;
  display: string;
  is_me: boolean;
  status: string;
  team: number | null;
};

/** Même règle que le serveur : une fois le défi commencé, une personne placée ne bouge plus. */
export const teamsAreSettled = (
  members: readonly TeamMember[],
  startsOn: string,
  today: string,
): boolean =>
  startsOn <= today &&
  members.every((member) => member.team !== null && member.status !== 'invited');

/** Les noms d'une équipe : les places proposées, et les personnes déjà fixées. */
export function teamNames(
  members: readonly TeamMember[],
  proposal: readonly TeamPlace[],
  team: 1 | 2,
): string[] {
  const placed = new Map(proposal.map((place) => [place.user_id, place.team]));
  return members
    .filter((member) => (placed.get(member.user_id) ?? member.team) === team)
    .map((member) => (member.is_me ? 'Vous' : member.display));
}
