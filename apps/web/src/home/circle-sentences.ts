import type { HomeCircle } from '@myrte/database';

/** « Prisca M. a bougé aujourd'hui · Course », ou un résumé dès deux personnes. */
export function activeSentence(active: HomeCircle['active']): string | null {
  const [first, second] = active;
  if (!first) return null;
  if (!second)
    return `${first.name} a bougé aujourd’hui${first.activity_label ? ` · ${first.activity_label}` : ''}`;
  const others = active.length - 2;
  if (others === 0) return `${first.name} et ${second.name} ont bougé aujourd’hui`;
  return `${first.name}, ${second.name} et ${others} autre${others > 1 ? 's' : ''} ont bougé aujourd’hui`;
}

const count = (n: number, one: string, many: string) => (n > 0 ? `${n} ${n > 1 ? many : one}` : '');

/** Une seule ligne pour tout ce qui attend dans le Cercle. */
export function newsSentence(
  news: Pick<HomeCircle, 'requests' | 'new_comments' | 'new_reactions'>,
): string | null {
  const parts = [
    count(news.requests, 'demande d’ami', 'demandes d’amis'),
    count(news.new_comments, 'nouveau commentaire', 'nouveaux commentaires'),
    count(news.new_reactions, 'nouvelle réaction', 'nouvelles réactions'),
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : null;
}
