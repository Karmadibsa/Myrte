import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionButton, EmptyState, InlineNotice, LoadingState } from '@myrte/ui';
import {
  createPost,
  getFeed,
  removeStoredPostPhoto,
  uploadPostPhoto,
  type FeedPost,
  type PostVisibility,
} from '@myrte/database';
import { buildPostPhotoPath, POST_BODY_MAX } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { socialErrorMessage } from '../lib/social-errors';
import { publicErrorMessage } from '../lib/user-errors';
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
  // Une ligne tant qu'on n'écrit pas : le Fil sert d'abord à lire.
  const [writing, setWriting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const { data, error: err } = await getFeed(supabase, PAGE);
    if (err) {
      setError(publicErrorMessage(err, 'home'));
      setPosts((p) => p ?? []);
      return;
    }
    setError(null);
    const list = (data ?? []) as FeedPost[];
    setPosts(list);
    setMore(list.length === PAGE);
    if (user) markCircleVisit(user.id);
  }, [user]);

  useEffect(() => {
    void load();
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
    setWriting(false);
    setPhoto(null);
    setPhotoName(null);
    if (fileRef.current) fileRef.current.value = '';
    setBusy(false);
    await load();
  }

  const open = writing || body.length > 0 || photo !== null;

  return (
    <div className="cf-stack">
      <form
        className="cf-card cf-composer"
        data-open={open}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setWriting(false);
        }}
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
          rows={open ? 3 : 1}
          onFocus={() => setWriting(true)}
          maxLength={POST_BODY_MAX}
          placeholder="Une sortie, une victoire, un coup de mou…"
          onChange={(e) => setBody(e.target.value)}
        />
        <div className="cf-row" hidden={!open}>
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
          {/* Le libellé ne prend pas le focus : sans cela, le clic refermerait le bloc avant d'agir. */}
          <label htmlFor="cf-photo" className="cf-file-btn" onMouseDown={(e) => e.preventDefault()}>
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
      </form>

      {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
      {error && posts?.length === 0 ? (
        <button type="button" className="btn soft" onClick={() => void load()}>
          Réessayer
        </button>
      ) : null}
      {posts === null ? <LoadingState label="Chargement du fil" lines={3} /> : null}
      {posts?.length === 0 && !error ? (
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
