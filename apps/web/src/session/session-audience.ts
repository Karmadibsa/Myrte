import type { SessionVisibility, SessionVisibilityLevel } from '@myrte/database';

export const AUDIENCES: readonly { id: SessionVisibilityLevel; label: string }[] = [
  { id: 'private', label: 'Privé' },
  { id: 'close_friends', label: 'Amis proches' },
  { id: 'friends', label: 'Tous mes amis' },
];

const isLevel = (value: unknown): value is SessionVisibilityLevel =>
  AUDIENCES.some((audience) => audience.id === value);

/** Une réponse illisible est une erreur : on n'affiche jamais « Privé » sans en être sûr. */
export function requireSessionVisibility(value: unknown, sessionId: string): SessionVisibility {
  const row = value as Partial<SessionVisibility> | null;
  if (
    row?.session_id !== sessionId ||
    !isLevel(row.usual) ||
    (row.level !== null && !isLevel(row.level))
  )
    throw new Error('invalid_session_visibility_response');
  return { session_id: row.session_id, level: row.level, usual: row.usual };
}

export function audienceNote(level: SessionVisibilityLevel | null): string | null {
  // Réglage habituel : la pastille cochée suffit.
  if (level === null) return null;
  if (level === 'private') return 'Vos amis ne voient pas cette séance.';
  return 'Ils voient le sport, le jour, la durée et la distance. Le reste suit vos réglages.';
}
