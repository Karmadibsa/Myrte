import { reactToPost, type FeedPost, type PostReactionKey } from '@myrte/database';
import {
  AwardIcon,
  FlagIcon,
  FlameIcon,
  HeartHandshakeIcon,
  InlineNotice,
  type IconProps,
} from '@myrte/ui';
import { useRef, useState, type JSX } from 'react';
import { socialErrorMessage } from '../lib/social-errors';
import { supabase } from '../lib/supabase';

const REACTIONS: { key: PostReactionKey; label: string; Icon: (p: IconProps) => JSX.Element }[] = [
  { key: 'motivating', label: 'Ça me motive', Icon: FlameIcon },
  { key: 'steady', label: 'Solide, la régularité', Icon: AwardIcon },
  { key: 'well_adapted', label: 'Bien joué d’avoir adapté', Icon: HeartHandshakeIcon },
  { key: 'milestone', label: 'Cap franchi', Icon: FlagIcon },
];

/**
 * Réactions prédéfinies. Sur sa propre publication, on lit seulement celles reçues ; ailleurs,
 * un premier bouton ouvre les quatre choix pour ne pas les répéter sous chaque publication.
 */
export function PostReactions({ post }: { post: FeedPost }) {
  const [mine, setMine] = useState(post.my_reaction);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  const total = (key: PostReactionKey) =>
    (post.reactions[key] ?? 0) - (post.my_reaction === key ? 1 : 0) + (mine === key ? 1 : 0);

  async function react(key: PostReactionKey) {
    const previous = mine;
    const next = mine === key ? null : key;
    const run = ++latest.current;
    setMine(next);
    setOpen(false);
    setError(null);
    const { error: err } = await reactToPost(supabase, post.id, next);
    if (err && run === latest.current) {
      setMine(previous);
      setError(socialErrorMessage(err));
    }
  }

  const received = REACTIONS.filter(({ key }) => total(key) > 0);
  if (post.is_mine)
    return received.length > 0 ? (
      <ul className="cf-reactions" aria-label="Réactions reçues">
        {received.map(({ key, label, Icon }) => (
          <li key={key} className="cf-reaction">
            <Icon size={16} />
            {label} <b>{total(key)}</b>
          </li>
        ))}
      </ul>
    ) : null;

  const shown = open ? REACTIONS : received;
  return (
    <>
      <div className="cf-reactions" role="group" aria-label="Réagir à cette publication">
        {shown.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            className="ak-pill cf-react"
            aria-pressed={mine === key}
            onClick={() => void react(key)}
          >
            <Icon size={16} />
            {label} {total(key) > 0 ? <b>{total(key)}</b> : null}
          </button>
        ))}
        {open || mine ? null : (
          <button
            type="button"
            className="ak-pill cf-react"
            aria-expanded={false}
            onClick={() => setOpen(true)}
          >
            <FlameIcon size={16} />
            Réagir
          </button>
        )}
      </div>
      {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
    </>
  );
}
