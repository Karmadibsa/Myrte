import { useEffect, useState } from 'react';
import { ActionButton, InlineNotice, useUndo } from '@myrte/ui';
import {
  createComment,
  deleteComment,
  deletePost,
  getPostComments,
  removeStoredPostPhoto,
  signPostPhoto,
  updateComment,
  type FeedPost,
  type PostComment,
} from '@myrte/database';
import { COMMENT_BODY_MAX } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { socialErrorMessage } from '../lib/social-errors';
import { formatWhen, VISIBILITY_LABELS } from './helpers';
import { PostEditor } from './PostEditor';
import { PostReactions } from './PostReactions';

const focusOnMount = (field: HTMLTextAreaElement | null) => field?.focus();

export function PostCard({
  post,
  onRemoved,
  onChanged,
}: {
  post: FeedPost;
  onRemoved: (id: string) => void;
  onChanged: () => void;
}) {
  const undo = useUndo();
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState<PostComment[] | null>(null);
  const [draft, setDraft] = useState('');
  const [privateNote, setPrivateNote] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editedComment, setEditedComment] = useState<{ id: string; body: string } | null>(null);
  const editId = `modifier-${post.id}`;

  useEffect(() => {
    let alive = true;
    if (post.photo_path) {
      void signPostPhoto(supabase, post.photo_path).then(({ data }) => {
        if (alive) setPhotoUrl(data?.signedUrl ?? null);
      });
    }
    return () => {
      alive = false;
    };
  }, [post.photo_path]);

  async function loadComments() {
    const { data, error: err } = await getPostComments(supabase, post.id);
    if (err) setError(socialErrorMessage(err));
    else setComments((data ?? []) as PostComment[]);
  }

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && comments === null) await loadComments();
  }

  async function send() {
    if (busy || draft.trim().length === 0) return;
    setBusy(true);
    setError(null);
    const { error: err } = await createComment(supabase, {
      postId: post.id,
      body: draft,
      privateToPostAuthor: privateNote,
    });
    setBusy(false);
    if (err) return setError(socialErrorMessage(err));
    setDraft('');
    setPrivateNote(false);
    await loadComments();
    onChanged();
  }

  function removeComment(id: string) {
    setComments((list) => (list ?? []).filter((c) => c.id !== id));
    undo({
      message: 'Commentaire supprimé',
      commit: async () => {
        const { error: err } = await deleteComment(supabase, id);
        if (err) setError(socialErrorMessage(err));
        onChanged();
      },
      onUndo: () => void loadComments(),
    });
  }

  function removePost() {
    onRemoved(post.id);
    undo({
      message: 'Publication supprimée',
      commit: async () => {
        const { data, error: err } = await deletePost(supabase, post.id);
        if (!err && typeof data === 'string') await removeStoredPostPhoto(supabase, data);
        onChanged();
      },
      onUndo: onChanged,
    });
  }

  async function saveComment() {
    if (!editedComment || busy || editedComment.body.trim().length === 0) return;
    setBusy(true);
    setError(null);
    const { error: err } = await updateComment(supabase, editedComment.id, editedComment.body);
    setBusy(false);
    if (err) return setError(socialErrorMessage(err));
    setEditedComment(null);
    await loadComments();
  }

  function closeEditor() {
    setEditing(false);
    // Le formulaire disparaît : le focus revient au bouton qui l'a ouvert.
    requestAnimationFrame(() => document.getElementById(editId)?.focus());
  }

  return (
    <article className="cf-post" aria-label={`Publication de ${post.author_display}`}>
      <header className="cf-post-head">
        <strong>{post.is_mine ? 'Vous' : post.author_display}</strong>
        <span className="cf-muted">
          {formatWhen(post.created_at)}
          {post.edited_at ? ' · modifié' : ''}
          {post.is_mine && post.visibility ? ` · ${VISIBILITY_LABELS[post.visibility]}` : ''}
        </span>
      </header>
      {editing ? (
        <PostEditor
          post={post}
          onSaved={() => {
            closeEditor();
            onChanged();
          }}
          onCancel={closeEditor}
          onDelete={removePost}
        />
      ) : (
        <>
          {post.body ? <p className="cf-post-body">{post.body}</p> : null}
          {photoUrl ? (
            <img
              className="cf-post-photo"
              src={photoUrl}
              alt={`Pièce jointe de ${post.author_display}`}
              loading="lazy"
            />
          ) : null}
        </>
      )}
      <div className="cf-post-actions">
        {editing ? null : <PostReactions post={post} />}
        <ActionButton variant="plain" size="m" onClick={() => void toggle()} aria-expanded={open}>
          {post.comment_count > 0 ? `Commentaires (${post.comment_count})` : 'Commenter'}
        </ActionButton>
        {post.is_mine && !editing ? (
          <ActionButton
            id={editId}
            variant="plain"
            size="m"
            aria-label="Modifier la publication"
            onClick={() => setEditing(true)}
          >
            Modifier
          </ActionButton>
        ) : null}
      </div>
      {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
      {open ? (
        <section className="cf-comments" aria-label="Commentaires">
          {comments === null ? <p className="cf-muted">Chargement…</p> : null}
          {comments?.map((c) =>
            editedComment?.id === c.id ? (
              <form
                key={c.id}
                className="cf-comment-form"
                aria-label="Modifier le commentaire"
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveComment();
                }}
              >
                <textarea
                  ref={focusOnMount}
                  aria-label="Votre commentaire à modifier"
                  value={editedComment.body}
                  maxLength={COMMENT_BODY_MAX}
                  rows={2}
                  onChange={(e) => setEditedComment({ id: c.id, body: e.target.value })}
                />
                <div className="ak-inline">
                  <button
                    type="submit"
                    className="btn soft"
                    disabled={busy || editedComment.body.trim().length === 0}
                  >
                    Enregistrer
                  </button>
                  <button type="button" className="link" onClick={() => setEditedComment(null)}>
                    Annuler
                  </button>
                </div>
              </form>
            ) : (
              <div key={c.id} className="cf-comment">
                <div>
                  <strong>{c.is_mine ? 'Vous' : c.author_display}</strong>{' '}
                  {c.edited_at ? <span className="cf-muted">modifié </span> : null}
                  {c.private_to_post_author ? (
                    <span className="cf-tag">Visible uniquement par l’auteur</span>
                  ) : null}
                  <p>{c.body}</p>
                </div>
                <div className="cf-comment-actions">
                  {c.is_mine ? (
                    <button
                      type="button"
                      className="link"
                      onClick={() => setEditedComment({ id: c.id, body: c.body })}
                    >
                      Modifier
                    </button>
                  ) : null}
                  {c.is_mine || post.is_mine ? (
                    <button type="button" className="link" onClick={() => removeComment(c.id)}>
                      Supprimer
                    </button>
                  ) : null}
                </div>
              </div>
            ),
          )}
          <form
            className="cf-comment-form"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <label className="cf-sr" htmlFor={`c-${post.id}`}>
              Votre commentaire
            </label>
            <textarea
              id={`c-${post.id}`}
              value={draft}
              maxLength={COMMENT_BODY_MAX}
              rows={2}
              placeholder="Un mot d’encouragement"
              onChange={(e) => setDraft(e.target.value)}
            />
            {!post.is_mine ? (
              <label className="cf-check">
                <input
                  type="checkbox"
                  checked={privateNote}
                  onChange={(e) => setPrivateNote(e.target.checked)}
                />
                <span>Visible uniquement par {post.author_display}</span>
              </label>
            ) : null}
            <ActionButton type="submit" size="m" busy={busy} disabled={draft.trim().length === 0}>
              Publier
            </ActionButton>
          </form>
        </section>
      ) : null}
    </article>
  );
}
