import { useCallback, useRef, useState } from 'react';
import {
  getMyCustomTags,
  getSessionDetails,
  setSessionDetails,
  type CustomTagRow,
  type SessionDetails,
} from '@myrte/database';
import { labelGroupOf } from '@myrte/domain';
import { requireCustomTags } from '../activities/custom-tags';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { usePrivateRead } from '../lib/usePrivateRead';
import {
  describeLabels,
  draftFromDetails,
  ELEVATION_ERROR,
  readLabels,
  requireSessionDetails,
  type LabelsDraft,
} from './labels';
import { LabelPicker } from './LabelPicker';

type Loaded = { details: SessionDetails; tags: CustomTagRow[] };
const labelsError = (cause: unknown) => publicErrorMessage(cause, 'session');

/** Préciser une séance, avant ou après : un bloc fermé, indépendant de la réponse à la séance. */
export function SessionLabels({ sessionId }: { sessionId: string }) {
  const load = useCallback(async (): Promise<Loaded> => {
    const [details, tags] = await Promise.all([
      getSessionDetails(supabase, sessionId),
      getMyCustomTags(supabase),
    ]);
    if (details.error) throw details.error;
    if (tags.error) throw tags.error;
    return { details: requireSessionDetails(details.data), tags: requireCustomTags(tags.data) };
  }, [sessionId]);
  const { data, error, retry } = usePrivateRead(load, labelsError);

  if (error)
    return (
      <p className="ak-fine">
        Étiquettes indisponibles.{' '}
        <button type="button" className="link" onClick={retry}>
          Réessayer
        </button>
      </p>
    );
  return data ? <Editor key={sessionId} {...data} /> : null;
}

function Editor({ details, tags }: Loaded) {
  const group = labelGroupOf(details.label_group);
  const [saved, setSaved] = useState(() => draftFromDetails(details));
  const [draft, setDraft] = useState(saved);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Chaque choix est gardé aussitôt : « Enregistrer » concerne la réponse à la séance, et une
  // étiquette oubliée derrière un second bouton serait perdue. Les envois partent dans l'ordre.
  const queue = useRef<Promise<void>>(Promise.resolve());
  const latest = useRef(draft);

  function save(next: LabelsDraft) {
    const input = readLabels(next, group);
    if (!input) return setError(ELEVATION_ERROR);
    setError(null);
    queue.current = queue.current.then(async () => {
      if (latest.current !== next) return;
      try {
        const result = await setSessionDetails(supabase, details.session_id, input);
        if (result.error) throw result.error;
        const confirmed = draftFromDetails(requireSessionDetails(result.data));
        setSaved(confirmed);
        if (latest.current !== next) return;
        latest.current = confirmed;
        setDraft(confirmed);
        setStatus('Précisions enregistrées.');
      } catch (cause) {
        if (latest.current === next) setError(labelsError(cause));
      }
    });
  }

  function patch(change: Partial<LabelsDraft>) {
    const next = { ...latest.current, ...change };
    latest.current = next;
    setStatus(null);
    setError(null);
    setDraft(next);
    // Un dénivelé s'enregistre en quittant le champ, pas à chaque chiffre.
    if (!('gain' in change || 'loss' in change)) save(next);
  }

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  return (
    <details className="more-details">
      <summary data-user-content>
        {describeLabels(saved, group, tags) || 'Type de séance (facultatif)'}
      </summary>
      <LabelPicker
        group={group}
        tags={tags}
        value={draft}
        onChange={patch}
        onLeaveField={() => {
          if (dirty) save(latest.current);
        }}
      />
      {error ? (
        <p role="alert">
          {error}{' '}
          <button type="button" className="link" onClick={() => save(latest.current)}>
            Réessayer
          </button>
        </p>
      ) : null}
      {status ? <p role="status">{status}</p> : null}
    </details>
  );
}
