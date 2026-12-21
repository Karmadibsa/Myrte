import { useCallback, useEffect, useState } from 'react';
import {
  getAdminSocialContent,
  setAdminContentHidden,
  type AdminSocialContent,
} from '@myrte/database';
import { publicErrorMessage } from '@myrte/domain';
import { useUndo } from '@myrte/ui';
import { ReadState } from '../ui/Page';
import { supabase } from '../lib/supabase';
import { useAdminRead } from '../auth/useAdminRead';

type Kind = 'post' | 'comment';

function parseContent(value: unknown): AdminSocialContent {
  const v = value as AdminSocialContent | null;
  if (!v || !Array.isArray(v.posts) || !Array.isArray(v.comments)) {
    throw new Error('admin_content_payload_invalid');
  }
  return v;
}

/**
 * Posts et commentaires partagés (jamais les contenus « privés »). Masquer est annulable
 * pendant 5 secondes, sans fenêtre de confirmation ; rétablir est immédiat.
 */
export function ContentModeration() {
  const load = useCallback(async () => {
    const result = await getAdminSocialContent(supabase, 50);
    if (result.error) throw result.error;
    return parseContent(result.data);
  }, []);
  const { phase, data, error, retry } = useAdminRead(load, 'social-content');
  const undo = useUndo();
  const [pendingHide, setPendingHide] = useState<ReadonlySet<string>>(new Set());
  const [actionError, setActionError] = useState<string | null>(null);
  // Pages plus anciennes chargées à la demande, et état masqué connu après une action.
  const [olderPosts, setOlderPosts] = useState<AdminSocialContent['posts']>([]);
  const [olderComments, setOlderComments] = useState<AdminSocialContent['comments']>([]);
  const [more, setMore] = useState<{ posts: boolean; comments: boolean } | null>(null);
  const [override, setOverride] = useState<ReadonlyMap<string, boolean>>(new Map());
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (!data) return;
    setOlderPosts([]);
    setOlderComments([]);
    setOverride(new Map());
    setMore({ posts: data.posts_more, comments: data.comments_more });
  }, [data]);

  function remember(id: string, hidden: boolean) {
    setOverride((current) => new Map(current).set(id, hidden));
  }

  async function loadOlder(kind: Kind) {
    if (!data) return;
    setLoadingMore(true);
    setActionError(null);
    try {
      const posts = [...data.posts, ...olderPosts];
      const comments = [...data.comments, ...olderComments];
      const result = await getAdminSocialContent(supabase, 50, {
        posts: kind === 'post' ? posts.at(-1)?.created_at : undefined,
        comments: kind === 'comment' ? comments.at(-1)?.created_at : undefined,
      });
      if (result.error) throw result.error;
      const page = parseContent(result.data);
      if (kind === 'post') {
        setOlderPosts((current) => [...current, ...page.posts]);
        setMore((m) => ({ posts: page.posts_more, comments: m?.comments ?? false }));
      } else {
        setOlderComments((current) => [...current, ...page.comments]);
        setMore((m) => ({ posts: m?.posts ?? false, comments: page.comments_more }));
      }
    } catch (e) {
      setActionError(publicErrorMessage(e, 'social'));
    } finally {
      setLoadingMore(false);
    }
  }

  function setPending(id: string, on: boolean) {
    setPendingHide((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function hide(kind: Kind, id: string) {
    setActionError(null);
    setPending(id, true);
    undo({
      message: kind === 'post' ? 'Post masqué' : 'Commentaire masqué',
      onUndo: () => setPending(id, false),
      commit: async () => {
        try {
          const result = await setAdminContentHidden(supabase, kind, id, true);
          if (result.error) throw result.error;
          remember(id, true);
        } catch (e) {
          setActionError(publicErrorMessage(e, 'social'));
        } finally {
          setPending(id, false);
        }
      },
    });
  }

  async function restore(kind: Kind, id: string) {
    setActionError(null);
    try {
      const result = await setAdminContentHidden(supabase, kind, id, false);
      if (result.error) throw result.error;
      remember(id, false);
    } catch (e) {
      setActionError(publicErrorMessage(e, 'social'));
    }
  }

  function row(
    kind: Kind,
    item: { id: string; author: string; body: string; created_at: string; hidden: boolean },
    extra?: string,
  ) {
    const hidden = (override.get(item.id) ?? item.hidden) || pendingHide.has(item.id);
    return (
      <li key={item.id} className={`content-item${hidden ? ' is-hidden' : ''}`}>
        <p className="content-meta">
          {item.author} · {new Date(item.created_at).toLocaleString('fr-FR')}
          {extra ? ` · ${extra}` : ''}
          {hidden ? ' · masqué' : ''}
        </p>
        <p className="content-body">{item.body || '(sans texte)'}</p>
        {hidden && !pendingHide.has(item.id) ? (
          <button type="button" className="btn line" onClick={() => void restore(kind, item.id)}>
            Rétablir
          </button>
        ) : hidden ? null : (
          <button type="button" className="btn line" onClick={() => hide(kind, item.id)}>
            Masquer
          </button>
        )}
      </li>
    );
  }

  return (
    <section aria-labelledby="content-title">
      <h2 id="content-title">Posts et commentaires</h2>
      <p>
        Masquer ne supprime rien : l’auteur garde son texte, les autres ne le voient plus. Les
        contenus privés et les photos ne sont jamais montrés ici.
      </p>
      {actionError ? <p role="alert">{actionError}</p> : null}
      <ReadState
        phase={phase}
        error={error}
        onRetry={retry}
        loading="Chargement des contenus…"
        failed="Impossible de charger les contenus."
        lines={3}
      />
      {phase === 'ready' && data ? (
        <>
          <h3>Posts ({data.posts.length + olderPosts.length})</h3>
          {data.posts.length === 0 ? (
            <p>Aucun post partagé.</p>
          ) : (
            <ul className="content-list">
              {[...data.posts, ...olderPosts].map((p) =>
                row('post', p, p.has_photo ? 'photo jointe (non affichée)' : undefined),
              )}
            </ul>
          )}
          {more?.posts ? (
            <button
              type="button"
              className="btn line"
              disabled={loadingMore}
              onClick={() => void loadOlder('post')}
            >
              Afficher les posts plus anciens
            </button>
          ) : null}
          <h3>Commentaires ({data.comments.length + olderComments.length})</h3>
          {data.comments.length === 0 ? (
            <p>Aucun commentaire partagé.</p>
          ) : (
            <ul className="content-list">
              {[...data.comments, ...olderComments].map((c) => row('comment', c))}
            </ul>
          )}
          {more?.comments ? (
            <button
              type="button"
              className="btn line"
              disabled={loadingMore}
              onClick={() => void loadOlder('comment')}
            >
              Afficher les commentaires plus anciens
            </button>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
