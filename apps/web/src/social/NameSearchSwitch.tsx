import { useEffect, useId, useState } from 'react';
import { getMyNameSearch, setMyNameSearch } from '@myrte/database';
import { socialErrorMessage } from '../lib/social-errors';
import { supabase } from '../lib/supabase';

/** Accord pour être trouvé par son nom. Jamais coché d'avance ; le retirer agit tout de suite. */
export function NameSearchSwitch() {
  const id = useId();
  // null : le réglage n'a pas pu être lu, on ne montre donc pas un état inventé.
  const [accepted, setAccepted] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void getMyNameSearch(supabase).then(
      ({ data, error }) => {
        if (!live) return;
        if (error) setMessage(socialErrorMessage(error));
        else setAccepted(data === true);
      },
      (cause: unknown) => {
        if (live) setMessage(socialErrorMessage(cause));
      },
    );
    return () => {
      live = false;
    };
  }, []);

  async function change(next: boolean) {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    setAccepted(next);
    try {
      const { error } = await setMyNameSearch(supabase, next);
      if (error) throw error;
      setMessage(
        next ? 'On peut maintenant vous trouver par votre nom.' : 'Votre nom n’apparaît plus.',
      );
    } catch (cause) {
      setAccepted(!next);
      setMessage(socialErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <label className="ak-switch">
        <span>On peut me trouver par mon nom</span>
        <input
          type="checkbox"
          checked={accepted === true}
          disabled={accepted === null}
          aria-describedby={`${id}-help`}
          onChange={(event) => void change(event.target.checked)}
        />
      </label>
      <p className="ak-fine" id={`${id}-help`}>
        Les membres qui cherchent votre nom, ou qui ont des amis en commun avec vous, voient alors
        votre nom, votre photo et le nombre de ces amis. Rien d’autre.
      </p>
      {message ? (
        <p role="status" className="ak-saved" key={message}>
          {message}
        </p>
      ) : null}
    </div>
  );
}
