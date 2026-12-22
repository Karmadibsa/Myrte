import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionButton, EmptyState, InlineNotice, LoadingState } from '@myrte/ui';
import {
  createPost,
  getFeed,
  removeStoredPostPhoto,
  setCommentMode,
  uploadPostPhoto,
  type CommentMode,
  type FeedPost,
  type PostVisibility,
} from '@myrte/database';
import { buildPostPhotoPath, POST_BODY_MAX } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { socialErrorMessage } from '../lib/social-errors';
import { useAuth } from '../auth/AuthProvider';
import { markCircleVisit } from '../home/circle-visit';
import { compressPhoto } from './photo';
import { PostCard } from './PostCard';
import { VISIBILITY_LABELS } from './helpers';

const PAGE = 15;

export function FeedTab() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<FeedPost[] | null>(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [body, setBody] = useState('');
  const [visibility, setVisibility] = useState<PostVisibility>('friends');
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<CommentMode>('salon');
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const { data, error: err } = await getFeed(supabase, PAGE);
    if (err) {
      setError(socialErrorMessage(err));
      setPosts((p) => p ?? []);
      return;
    }
    const list = (data ?? []) as FeedPost[];
    setPosts(list);
    setMore(list.length === PAGE);
    if (user) markCircleVisit(user.id);
  }, [user]);

  useEffect(() => {
    void load();
    void supabase
      .from('social_preferences')
      .select('comment_mode')
      .maybeSingle()
      .then(({ data }) => {
        if (data?.comment_mode === 'cloisonne') setMode('cloisonne');
      });
  }, [load]);

  async function loadMore() {
    const last = posts?.[posts.length - 1];
    if (!last) return;
    const { data, error: err } = await getFeed(supabase, PAGE, last.created_at);
    if (err) return setError(socialErrorMessage(err));
    const list = (data ?? []) as FeedPost[];
    setPosts((p) => [...(p ?? []), ...list]);
    setMore(list.length === PAGE);
  }

  async function pickPhoto(file: File | undefined) {
    setError(null);
    if (!file) return;
    const blob = await compressPhoto(file);
    if (!blob) {
      setError('Cette image ne peut pas être réduite à 100 Ko. Essayez une autre photo.');
      return;
    }
    setPhoto(blob);
    setPhotoName(file.name);
  }

  async function publish() {
    if (busy || !user || (body.trim().length === 0 && !photo)) return;
    setBusy(true);
    setError(null);
    let path: string | null = null;
    if (photo) {
      path = buildPostPhotoPath(user.id, crypto.randomUUID());
      const { error: upErr } = await uploadPostPhoto(supabase, path, photo);
      if (upErr) {
        setBusy(false);
        return setError('La photo n’a pas pu être envoyée. Réessayez.');
      }
    }
    const { error: err } = await createPost(supabase, { body, visibility, photoPath: path });
    if (err) {
      if (path) await removeStoredPostPhoto(supabase, path);
      setBusy(false);
      return setError(socialErrorMessage(err));
    }
    setBody('');
    setPhoto(null);
    setPhotoName(null);
    if (fileRef.current) fileRef.current.value = '';
    setBusy(false);
    await load();
  }

  async function toggleMode() {
    const next: CommentMode = mode === 'salon' ? 'cloisonne' : 'salon';
    const { error: err } = await setCommentMode(supabase, next);
    if (err) setError(socialErrorMessage(err));
    else setMode(next);
  }

  return (
    <div className="cf-stack">
      <form
        className="cf-card"
        onSubmit={(e) => {
          e.preventDefault();
          void publish();
        }}
      >
        <label className="cf-sr" htmlFor="cf-body">
          Partager quelque chose
        </label>
        <textarea
          id="cf-body"
          value={body}
          rows={3}
          maxLength={POST_BODY_MAX}
          placeholder="Une sortie, une victoire, un coup de mou…"
          onChange={(e) => setBody(e.target.value)}
        />
        <div className="cf-row">
          <label className="cf-inline-field">
            <span className="cf-muted">Visible par</span>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as PostVisibility)}
            >
              {(Object.keys(VISIBILITY_LABELS) as PostVisibility[]).map((v) => (
                <option key={v} value={v}>
                  {VISIBILITY_LABELS[v]}
                </option>
              ))}
            </select>
          </label>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="cf-sr"
            id="cf-photo"
            onChange={(e) => void pickPhoto(e.target.files?.[0])}
          />
          <label htmlFor="cf-photo" className="cf-file-btn">
            {photoName ? `Photo : ${photoName}` : 'Ajouter une photo'}
          </label>
          <ActionButton
            type="submit"
            size="m"
            busy={busy}
            disabled={body.trim().length === 0 && !photo}
          >
            Publier
          </ActionButton>
        </div>
        <p className="cf-muted">La photo est réduite sur votre appareil (WebP, 100 Ko au plus).</p>
      </form>

      <label className="cf-check cf-card-lite">
        <input type="checkbox" checked={mode === 'cloisonne'} onChange={() => void toggleMode()} />
        <span>
          Commentaires cloisonnés : chacun ne voit sous mes publications que mes commentaires et
          ceux de ses propres amis.
        </span>
      </label>

      {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
      {posts === null ? <LoadingState label="Chargement du fil" lines={3} /> : null}
      {posts?.length === 0 ? (
        <EmptyState title="Rien pour l’instant">
          Les publications de vos amis et les vôtres apparaîtront ici.
        </EmptyState>
      ) : null}
      {posts?.map((p) => (
        <PostCard
          key={p.id}
          post={p}
          onRemoved={(id) => setPosts((list) => (list ?? []).filter((x) => x.id !== id))}
          onChanged={() => void load()}
        />
      ))}
      {more ? (
        <ActionButton variant="secondary" size="m" onClick={() => void loadMore()}>
          Voir plus
        </ActionButton>
      ) : null}
    </div>
  );
}
