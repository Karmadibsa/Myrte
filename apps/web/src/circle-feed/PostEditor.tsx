import {
  removePostPhoto,
  removeStoredPostPhoto,
  setPostPhoto,
  updatePost,
  uploadPostPhoto,
  type FeedPost,
  type PostVisibility,
} from '@myrte/database';
import { buildPostPhotoPath, POST_BODY_MAX } from '@myrte/domain';
import { InlineNotice } from '@myrte/ui';
import { useEffect, useId, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { socialErrorMessage } from '../lib/social-errors';
import { supabase } from '../lib/supabase';
import { VISIBILITY_LABELS } from './helpers';
import { compressPhoto } from './photo';

type Photo = { kind: 'keep' } | { kind: 'remove' } | { kind: 'replace'; blob: Blob; name: string };

/** Modifier sa publication : texte, photo et visibilité s'enregistrent ensemble. */
export function PostEditor({
  post,
  onSaved,
  onCancel,
  onDelete,
}: {
  post: FeedPost;
  onSaved: () => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const { user } = useAuth();
  const id = useId();
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [body, setBody] = useState(post.body);
  const [visibility, setVisibility] = useState<PostVisibility>(post.visibility ?? 'friends');
  const [photo, setPhoto] = useState<Photo>({ kind: 'keep' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    textRef.current?.focus();
  }, []);

  const hasPhoto = photo.kind === 'replace' || (photo.kind === 'keep' && post.photo_path !== null);
  const empty = body.trim().length === 0 && !hasPhoto;

  async function pick(file: File | undefined) {
    if (!file) return;
    setError(null);
    const blob = await compressPhoto(file);
    if (blob) setPhoto({ kind: 'replace', blob, name: file.name });
    else setError('Cette image ne peut pas être réduite à 100 Ko. Essayez une autre photo.');
  }

  async function replacePhoto(blob: Blob): Promise<string | null> {
    if (!user) return 'Votre session a expiré. Reconnectez-vous.';
    const path = buildPostPhotoPath(user.id, crypto.randomUUID());
    const { error: uploadError } = await uploadPostPhoto(supabase, path, blob);
    if (uploadError) return 'La photo n’a pas pu être envoyée. Réessayez.';
    const { data, error: err } = await setPostPhoto(supabase, post.id, path);
    if (err) {
      await removeStoredPostPhoto(supabase, path);
      return socialErrorMessage(err);
    }
    if (typeof data === 'string') await removeStoredPostPhoto(supabase, data);
    return null;
  }

  async function save() {
    if (busy || empty) return;
    setBusy(true);
    setError(null);
    // Une publication garde toujours un texte ou une photo : la nouvelle photo arrive avant que le
    // texte se vide, l'ancienne part après que le texte est écrit.
    if (photo.kind === 'replace') {
      const problem = await replacePhoto(photo.blob);
      if (problem) {
        setBusy(false);
        return setError(problem);
      }
      // Déjà en place : un nouvel essai après une panne ne l'envoie pas deux fois.
      setPhoto({ kind: 'keep' });
    }
    const { error: err } = await updatePost(supabase, post.id, { body, visibility });
    if (err) {
      setBusy(false);
      return setError(socialErrorMessage(err));
    }
    if (photo.kind === 'remove') {
      const { data, error: removeError } = await removePostPhoto(supabase, post.id);
      if (removeError) {
        setBusy(false);
        return setError(socialErrorMessage(removeError));
      }
      if (typeof data === 'string') await removeStoredPostPhoto(supabase, data);
    }
    setBusy(false);
    onSaved();
  }

  return (
    <form
      className="ak-form cf-editor"
      aria-label="Modifier la publication"
      aria-busy={busy}
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <label className="cf-field">
        <span>Texte</span>
        <textarea
          ref={textRef}
          value={body}
          rows={3}
          maxLength={POST_BODY_MAX}
          onChange={(event) => setBody(event.target.value)}
        />
      </label>
      <label className="cf-field">
        <span>Visible par</span>
        <select
          value={visibility}
          onChange={(event) => setVisibility(event.target.value as PostVisibility)}
        >
          {(Object.keys(VISIBILITY_LABELS) as PostVisibility[]).map((value) => (
            <option key={value} value={value}>
              {VISIBILITY_LABELS[value]}
            </option>
          ))}
        </select>
      </label>
      <div className="cf-row">
        <input
          type="file"
          accept="image/*"
          className="cf-sr"
          id={`${id}-photo`}
          onChange={(event) => void pick(event.target.files?.[0])}
        />
        <label htmlFor={`${id}-photo`} className="cf-file-btn">
          {photo.kind === 'replace'
            ? `Photo : ${photo.name}`
            : hasPhoto
              ? 'Remplacer la photo'
              : 'Ajouter une photo'}
        </label>
        {hasPhoto ? (
          <button type="button" className="link" onClick={() => setPhoto({ kind: 'remove' })}>
            Retirer la photo
          </button>
        ) : null}
      </div>
      {photo.kind === 'remove' && post.photo_path ? (
        <p className="ak-fine" role="status">
          La photo sera effacée à l’enregistrement.
        </p>
      ) : null}
      {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
      <div className="ak-after-actions">
        <button type="submit" className="btn now" disabled={busy || empty}>
          {busy ? 'Enregistrement…' : 'Enregistrer'}
        </button>
        <button type="button" className="btn soft" disabled={busy} onClick={onCancel}>
          Annuler
        </button>
      </div>
      <button type="button" className="link ak-aside ak-danger" disabled={busy} onClick={onDelete}>
        Supprimer la publication
      </button>
    </form>
  );
}
