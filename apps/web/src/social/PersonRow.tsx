import type { SocialReactionKey } from '@myrte/domain';
import { useId, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Link } from '../app/Link';
import { Avatar } from './Avatar';

export type Reaction = { key: SocialReactionKey; label_fr: string };

/** Une personne ou une activité sur une ligne. « Encourager » déplie les mots à envoyer. */
export function PersonRow({
  name,
  photo,
  title,
  detail,
  to,
  cheers = [],
  busy = false,
  action = 'Encourager',
  onCheer,
}: {
  name: string;
  photo: string | undefined;
  title?: ReactNode;
  detail?: ReactNode;
  to?: string;
  cheers?: Reaction[];
  busy?: boolean;
  action?: 'Encourager' | 'Répondre';
  onCheer?: (key: SocialReactionKey) => Promise<boolean | undefined>;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [allWords, setAllWords] = useState(false);
  const who = (
    <>
      <Avatar name={name} photo={photo} />
      <span>
        <strong>{title ?? name}</strong>
        {detail ? <small>{detail}</small> : null}
      </span>
    </>
  );
  return (
    <li>
      <div className="ak-friend">
        {to ? (
          <Link className="ak-friend-who" to={to}>
            {who}
          </Link>
        ) : (
          <div className="ak-friend-who">{who}</div>
        )}
        {cheers.length > 0 ? (
          <button
            type="button"
            className="ak-pill"
            aria-expanded={open}
            aria-controls={id}
            aria-label={`${action}${action === 'Répondre' ? ' à' : ''} ${name}`}
            onClick={() => setOpen((shown) => !shown)}
          >
            {action}
          </button>
        ) : null}
      </div>
      {open ? (
        <div id={id} className="ak-pills ak-unfold" role="group" aria-label={`Un mot pour ${name}`}>
          {cheers.slice(0, allWords ? undefined : 4).map((reaction) => (
            <button
              key={reaction.key}
              type="button"
              className="ak-pill"
              disabled={busy}
              onClick={async () => {
                if (await onCheer?.(reaction.key)) setOpen(false);
              }}
            >
              {reaction.label_fr}
            </button>
          ))}
          {allWords || cheers.length <= 4 ? null : (
            <button
              type="button"
              className="link"
              onClick={(event) => {
                // Le bouton disparaît : le focus passe au premier mot qui arrive à sa place.
                const list = event.currentTarget.parentElement;
                flushSync(() => setAllWords(true));
                list?.querySelectorAll('button')[4]?.focus();
              }}
            >
              D’autres mots
            </button>
          )}
        </div>
      ) : null}
    </li>
  );
}

/** Les premières lignes d'une liste, le reste à la demande. */
export function ShortList({
  items,
  shown,
  noun,
}: {
  items: ReactNode[];
  shown: number;
  noun: [one: string, many: string];
}) {
  const rest = items.length - shown;
  return (
    <>
      <ul className="ak-friends">{items.slice(0, shown)}</ul>
      {rest > 0 ? (
        <details className="more-details">
          <summary>
            Voir {rest} autre{rest > 1 ? 's' : ''} {rest > 1 ? noun[1] : noun[0]}
          </summary>
          <ul className="ak-friends">{items.slice(shown)}</ul>
        </details>
      ) : null}
    </>
  );
}
