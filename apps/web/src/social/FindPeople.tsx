import { useEffect, useId, useState } from 'react';
import { findPeople, type FoundPerson } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { Avatar } from './Avatar';
import { NameSearchSwitch } from './NameSearchSwitch';

const mutualLabel = (count: number) =>
  count === 0 ? null : count === 1 ? '1 ami en commun' : `${count} amis en commun`;

const relationLabel = { friend: 'Déjà ami', sent: 'Demande envoyée', received: 'Vous a invité' };

/**
 * Recherche par prénom ou nom. Seules les personnes qui l'ont accepté apparaissent. Champ vide :
 * celles avec qui on a des amis en commun.
 */
export function FindPeople({
  busy,
  onAdd,
}: {
  busy: boolean;
  onAdd: (person: FoundPerson) => Promise<boolean>;
}) {
  const id = useId();
  const [text, setText] = useState('');
  const [round, setRound] = useState(0);
  // Les résultats portent le texte cherché : une réponse tardive n'est jamais prise pour la bonne.
  const [found, setFound] = useState<{ query: string; people: FoundPerson[] | null } | null>(null);
  const query = text.trim();
  const tooShort = query.length === 1;

  useEffect(() => {
    if (tooShort) return;
    let live = true;
    const show = (people: FoundPerson[] | null) => {
      if (live) setFound({ query, people });
    };
    const timer = window.setTimeout(
      () => {
        void findPeople(supabase, query || null).then(
          ({ data, error }) => show(error ? null : ((data ?? []) as FoundPerson[])),
          () => show(null),
        );
      },
      query ? 250 : 0,
    );
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [query, tooShort, round]);

  const current = !tooShort && found?.query === query ? found : null;
  const people = current?.people ?? [];

  return (
    <section className="circle-card ak-find" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>Chercher par nom</h2>
      <label>
        Prénom ou nom
        <input
          type="search"
          autoComplete="off"
          maxLength={60}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <div aria-live="polite">
        {current && current.people === null && query ? (
          <p>La recherche n’a pas répondu. Réessayez dans un instant.</p>
        ) : null}
        {current?.people?.length === 0 && query ? (
          <p>
            Personne à ce nom parmi ceux qui acceptent d’être trouvés. Demandez-lui son identifiant
            ou envoyez une invitation.
          </p>
        ) : null}
        {people.length > 0 ? (
          <>
            {query ? null : <h3 className="h3">Vous avez des amis en commun</h3>}
            <ul className="ak-find-list">
              {people.map((person) => (
                <li key={person.user_id} className="ak-friend">
                  <span className="ak-find-who">
                    <Avatar
                      name={person.display_name}
                      photo={
                        person.image_webp
                          ? `data:image/webp;base64,${person.image_webp}`
                          : undefined
                      }
                    />
                    <span>
                      {person.display_name}
                      {person.mutual_friends > 0 ? (
                        <small>{mutualLabel(person.mutual_friends)}</small>
                      ) : null}
                    </span>
                  </span>
                  {person.relation === 'none' ? (
                    <button
                      type="button"
                      className="ak-pill"
                      disabled={busy}
                      aria-label={`Ajouter ${person.display_name} en ami`}
                      onClick={() => void onAdd(person).then(() => setRound((n) => n + 1))}
                    >
                      Ajouter
                    </button>
                  ) : (
                    <small>{relationLabel[person.relation]}</small>
                  )}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
      <NameSearchSwitch />
    </section>
  );
}
