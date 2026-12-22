import { setMyProfilePhoto } from '@myrte/database';
import { useUndo } from '@myrte/ui';
import { useId, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { socialErrorMessage } from '../lib/social-errors';
import { supabase } from '../lib/supabase';
import { Avatar } from './Avatar';
import { forgetCirclePhotos, useCirclePhotos } from './circle-photos';
import { profileThumbnail } from './profile-photo';

/** Photo facultative. Elle s'enregistre dès le choix, sans attendre le reste du profil. */
export function ProfilePhotoField({ name }: { name: string }) {
  const { user } = useAuth();
  const id = useId();
  const undo = useUndo();
  const saved = useCirclePhotos().get(user?.id ?? '');
  // undefined : ce que dit le serveur ; null : retirée ; texte : la nouvelle.
  const [local, setLocal] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const photo = local === undefined ? saved : (local ?? undefined);

  async function pick(file: File | undefined) {
    if (!file || busy) return;
    setBusy(true);
    setMessage(null);
    const image = await profileThumbnail(file);
    if (!image) {
      setBusy(false);
      return setMessage('Cette image ne peut pas être utilisée. Essayez une autre photo.');
    }
    const { error } = await setMyProfilePhoto(supabase, image);
    setBusy(false);
    if (error) return setMessage(socialErrorMessage(error));
    forgetCirclePhotos();
    setLocal(`data:image/webp;base64,${image}`);
    setMessage('Photo enregistrée.');
  }

  function remove() {
    const previous = local;
    setLocal(null);
    setMessage(null);
    undo({
      message: 'Photo retirée',
      onUndo: () => setLocal(previous),
      commit: async () => {
        const { error } = await setMyProfilePhoto(supabase, null);
        forgetCirclePhotos();
        if (error) {
          setLocal(previous);
          setMessage(socialErrorMessage(error));
        }
      },
    });
  }

  return (
    <div className="ak-photo" role="group" aria-label="Photo de profil, facultative">
      <Avatar name={name} photo={photo} />
      <div>
        <div className="ak-inline">
          <input
            type="file"
            accept="image/*"
            className="sr"
            id={id}
            disabled={busy}
            onChange={(event) => {
              void pick(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          <label htmlFor={id} className="ak-pill">
            {photo ? 'Changer la photo' : 'Ajouter une photo'}
          </label>
          {photo ? (
            <button type="button" className="ak-pill" disabled={busy} onClick={remove}>
              Retirer
            </button>
          ) : null}
        </div>
        <p className="ak-fine">
          Facultative. Vue de vos amis, et de ceux qui vous cherchent si vous l’acceptez.
        </p>
        {message ? (
          <p role="status" className="ak-saved" key={message}>
            {message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
