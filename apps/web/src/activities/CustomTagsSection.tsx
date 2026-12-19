import { LoadingState, useUndo } from '@myrte/ui';
import { useEffect, useState, type FormEvent } from 'react';
import {
  createCustomTag,
  deleteCustomTag,
  getMyCustomTags,
  type CustomTagRow,
  type CustomTagTone,
} from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { CUSTOM_TAG_TONES, requireCustomTags, validateCustomTagLabel } from './custom-tags';

export function CustomTagsSection() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [ownerState, setOwnerState] = useState<{
    ownerId: string | null;
    tags: CustomTagRow[];
    loading: boolean;
    error: string | null;
  }>({
    ownerId: null,
    tags: [],
    loading: true,
    error: null,
  });
  const undo = useUndo();
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [label, setLabel] = useState('');
  const [tone, setTone] = useState<CustomTagTone>('plum');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setOwnerState({ ownerId: userId, tags: [], loading: true, error: null });
    setStatus(null);
    setActionError(null);

    void (async () => {
      try {
        const res = await getMyCustomTags(supabase);
        if (cancelled) return;
        if (res.error) throw res.error;
        setOwnerState({
          ownerId: userId,
          tags: requireCustomTags(res.data),
          loading: false,
          error: null,
        });
      } catch (cause) {
        if (cancelled) return;
        setOwnerState({
          ownerId: userId,
          tags: [],
          loading: false,
          error: publicErrorMessage(cause, 'activities'),
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const tags = (ownerState.ownerId === userId ? ownerState.tags : []).filter(
    (tag) => !hiddenIds.includes(tag.id),
  );
  const loading = ownerState.ownerId !== userId || ownerState.loading;
  const loadError = ownerState.ownerId === userId ? ownerState.error : null;

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    if (!userId || busy || loading) return;
    const validation = validateCustomTagLabel(label, tags);
    if (validation) {
      setActionError(validation);
      setStatus(null);
      return;
    }

    setBusy(true);
    setActionError(null);
    setStatus(null);
    try {
      const res = await createCustomTag(supabase, { label: label.trim(), tone });
      if (res.error) throw res.error;
      const created = requireCustomTags([res.data])[0];
      if (created) {
        setOwnerState((prev) =>
          prev.ownerId === userId ? { ...prev, tags: [...prev.tags, created] } : prev,
        );
      }
      setLabel('');
      setStatus('Tag personnel ajouté.');
    } catch (cause) {
      setActionError(publicErrorMessage(cause, 'activities'));
    } finally {
      setBusy(false);
    }
  }

  function onDelete(tag: CustomTagRow) {
    if (!userId || busy || loading) return;
    setActionError(null);
    setStatus(null);
    // Le tag disparaît tout de suite ; il n'est supprimé pour de bon qu'au bout de 5 secondes.
    setHiddenIds((ids) => [...ids, tag.id]);
    const show = () => setHiddenIds((ids) => ids.filter((id) => id !== tag.id));
    undo({
      message: `Tag « ${tag.label} » retiré.`,
      onUndo: show,
      commit: async () => {
        try {
          const res = await deleteCustomTag(supabase, tag.id);
          if (res.error) throw res.error;
          setOwnerState((prev) =>
            prev.ownerId === userId
              ? { ...prev, tags: prev.tags.filter((item) => item.id !== tag.id) }
              : prev,
          );
          setHiddenIds((ids) => ids.filter((id) => id !== tag.id));
        } catch (cause) {
          show();
          setActionError(publicErrorMessage(cause, 'activities'));
        }
      },
    });
  }

  return (
    <section className="tags-section" aria-labelledby="custom-tags-title">
      <h2 id="custom-tags-title">Mes tags personnels</h2>
      <p className="muted">
        Créez vos propres repères (ex. : en douceur, avant le travail, genou sensible) avec vos
        propres mots. Ils restent privés sur votre compte.
      </p>

      {loading ? <LoadingState label="Chargement de vos tags personnels…" /> : null}
      {loadError ? <p role="alert">{loadError}</p> : null}
      {actionError ? <p role="alert">{actionError}</p> : null}
      {status ? <p role="status">{status}</p> : null}

      {!loading && !loadError ? (
        tags.length === 0 ? (
          <p className="muted">Aucun tag personnel pour le moment.</p>
        ) : (
          <ul className="tags-list">
            {tags.map((tag) => (
              <li key={tag.id} className={`tag-chip tone-${tag.tone}`}>
                <span>{tag.label}</span>
                <button
                  type="button"
                  className="tag-del-btn"
                  disabled={busy}
                  aria-label={`Supprimer le tag ${tag.label}`}
                  onClick={() => onDelete(tag)}
                >
                  Retirer
                </button>
              </li>
            ))}
          </ul>
        )
      ) : null}

      <form className="tags-form" onSubmit={(event) => void onCreate(event)}>
        <label htmlFor="custom-tag-label-input">Nom du tag personnel</label>
        <input
          id="custom-tag-label-input"
          type="text"
          maxLength={40}
          value={label}
          disabled={busy || loading || Boolean(loadError)}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Ex. : Séance du matin, Douceur"
        />

        <fieldset className="planb-fieldset">
          <legend>Couleur du repère</legend>
          <div className="tags-tone-row">
            {CUSTOM_TAG_TONES.map((item) => (
              <button
                key={item.value}
                type="button"
                disabled={busy}
                className={tone === item.value ? 'pill active' : 'pill'}
                aria-pressed={tone === item.value}
                onClick={() => setTone(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <button type="submit" disabled={busy || loading || Boolean(loadError)}>
            {busy ? 'Enregistrement…' : 'Ajouter le tag'}
          </button>
        </div>
      </form>
    </section>
  );
}
