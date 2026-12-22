import { useEffect, useId, useState } from 'react';
import { setCommentMode } from '@myrte/database';
import { socialErrorMessage } from '../lib/social-errors';
import { supabase } from '../lib/supabase';

/** Qui lit les commentaires sous mes publications : tous mes amis, ou seulement les amis communs. */
export function CommentModeSwitch() {
  const id = useId();
  // null : le réglage n'a pas pu être lu, on ne montre donc pas un état inventé.
  const [walled, setWalled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void supabase
      .from('social_preferences')
      .select('comment_mode')
      .maybeSingle()
      .then(({ data, error }) => {
        if (!live) return;
        if (error) setMessage(socialErrorMessage(error));
        else setWalled(data?.comment_mode === 'cloisonne');
      });
    return () => {
      live = false;
    };
  }, []);

  async function change(next: boolean) {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    setWalled(next);
    try {
      const { error } = await setCommentMode(supabase, next ? 'cloisonne' : 'salon');
      if (error) throw error;
      setMessage('Réglage enregistré.');
    } catch (cause) {
      setWalled(!next);
      setMessage(socialErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <label className="ak-switch">
        <span>Séparer les commentaires de mes amis</span>
        <input
          type="checkbox"
          checked={walled === true}
          disabled={walled === null}
          aria-describedby={`${id}-help`}
          onChange={(event) => void change(event.target.checked)}
        />
      </label>
      <p className="ak-fine" id={`${id}-help`}>
        Sous vos publications, chacun ne lit alors que vos commentaires et ceux de ses propres amis.
      </p>
      {message ? (
        <p role="status" className="ak-saved" key={message}>
          {message}
        </p>
      ) : null}
    </div>
  );
}
