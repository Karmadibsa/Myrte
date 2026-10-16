import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { createSpontaneousSession, getSystemAndOwnActivityTypes } from '@myrte/database';
import type { CreateSpontaneousSessionInput } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { confirmedRpcRow } from '../lib/rpc-confirmation';
import { useAuth } from '../auth/AuthProvider';
import { queueOfflineMutation } from '../offline/mutations';
import { cacheActivityCatalog, readCachedActivityCatalog } from '../offline/activity-catalog';
import { clearExpiredLocalData, getDraft, isDraftRevisionCurrent, removeDraftGuarded, saveDraftGuarded } from '../offline/drafts';
import { readSpontaneousFormDraft, spontaneousFormDraftId, type SpontaneousFormDraft } from '../offline/spontaneous-form-draft';
import { isUncertainNetworkFailure, saveUncertainSubmissionLocally } from '../offline/network-fallback';

type Activity = { id: string; label: string };

function toLocalDateTimeInput(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

export function SpontaneousSessionPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [formDraft, setFormDraft] = useState<SpontaneousFormDraft>(() => ({
    clientRequestId: crypto.randomUUID(),
    activityTypeId: '',
    startedAt: toLocalDateTimeInput(new Date()),
    duration: '',
    distance: '',
    feeling: '',
  }));
  const [draftReady, setDraftReady] = useState(false);
  const [localConflict, setLocalConflict] = useState(false);
  const [draftStatus, setDraftStatus] = useState<'restored' | 'saving' | 'saved' | 'unavailable' | null>(null);
  const editedRef = useRef(false);
  const draftRevisionRef = useRef(0);
  const completedRef = useRef(false);
  const currentUserRef = useRef<string | null>(user?.id ?? null);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const draftTokenRef = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queued, setQueued] = useState(false);
  const [needsServerVerification, setNeedsServerVerification] = useState(false);
  const [fallbackInput, setFallbackInput] = useState<CreateSpontaneousSessionInput | null>(null);

  async function persistDraft(snapshot: SpontaneousFormDraft, userId: string) {
    const outcome = await saveDraftGuarded({
      id: spontaneousFormDraftId(userId), userId,
      kind: 'spontaneous_session', payload: snapshot,
    }, draftTokenRef.current);
    if (outcome.status === 'saved') {
      draftTokenRef.current = outcome.revisionToken;
      return;
    }
    if (outcome.status === 'conflict') {
      setLocalConflict(true);
      throw new Error('local_draft_concurrent_change');
    }
    throw new Error('local_draft_privacy_changed');
  }

  function changeDraft(patch: Partial<SpontaneousFormDraft>) {
    draftRevisionRef.current += 1;
    editedRef.current = true;
    setFormDraft((current) => ({
      ...current,
      ...patch,
      // If the original request may have reached the server, a deliberate
      // edit starts a new intent instead of reusing a key with new payload.
      clientRequestId: fallbackInput ? crypto.randomUUID() : current.clientRequestId,
    }));
    setFallbackInput(null);
  }

  useEffect(() => {
    const userId = user?.id;
    currentUserRef.current = userId ?? null;
    completedRef.current = false;
    editedRef.current = false;
    draftRevisionRef.current += 1;
    setDraftReady(false);
    setLocalConflict(false);
    setQueued(false);
    setNeedsServerVerification(false);
    draftTokenRef.current = null;
    setDraftStatus(null);
    let active = true;

    if (userId) {
      void (async () => {
        try {
          await clearExpiredLocalData();
          const stored = await getDraft(spontaneousFormDraftId(userId), userId);
          const restored = readSpontaneousFormDraft(stored?.kind === 'spontaneous_session' ? stored.payload : null);
          if (active && !editedRef.current) draftTokenRef.current = stored?.revisionToken ?? null;
          if (active && !editedRef.current && restored) {
            setFormDraft(restored);
            setDraftStatus('restored');
          }
        } catch {
          if (active) setDraftStatus('unavailable');
        } finally {
          if (active) setDraftReady(true);
        }
      })();
    }

    return () => {
      active = false;
      if (currentUserRef.current === userId) currentUserRef.current = null;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!draftReady || !user?.id || !editedRef.current || completedRef.current || queued || localConflict) return;
    const userId = user.id;
    let active = true;
    const revision = draftRevisionRef.current;
    setDraftStatus('saving');
    const timer = setTimeout(() => {
      writeQueueRef.current = writeQueueRef.current.catch(() => {}).then(async () => {
        if (completedRef.current || currentUserRef.current !== userId || revision !== draftRevisionRef.current) return;
        await persistDraft(formDraft, userId);
      });
      void writeQueueRef.current.then(
        () => { if (active && !completedRef.current && revision === draftRevisionRef.current && currentUserRef.current === userId) setDraftStatus('saved'); },
        () => { if (active && !completedRef.current && revision === draftRevisionRef.current && currentUserRef.current === userId) setDraftStatus('unavailable'); },
      );
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [draftReady, formDraft, user?.id, queued, localConflict]);

  async function clearFinishedDraft(userId: string | undefined) {
    completedRef.current = true;
    draftRevisionRef.current += 1;
    await writeQueueRef.current.catch(() => {});
    if (!userId) return;
    try {
      const result = await removeDraftGuarded(spontaneousFormDraftId(userId), userId, draftTokenRef.current);
      if (result === 'conflict') {
        setLocalConflict(true);
        setDraftStatus('unavailable');
        return;
      }
      if (result !== 'deleted') throw new Error('local_draft_privacy_changed');
      draftTokenRef.current = null;
      setDraftStatus(null);
    } catch {
      // The server or offline queue has the result; do not claim that
      // failure to clear a browser-local copy undid a committed mutation.
      setDraftStatus('unavailable');
    }
  }

  useEffect(() => {
    let active = true;
    const userId = user?.id;
    if (userId) {
      void readCachedActivityCatalog(userId).then((cached) => {
        if (active && cached) setActivities((current) => current.length ? current : cached);
      }).catch(() => {});
    }
    void (async () => {
      try {
        const result = await getSystemAndOwnActivityTypes(supabase);
        if (!active) return;
        if (result.error) setError(publicErrorMessage(result.error, 'session'));
        else {
          const available = (result.data ?? []) as Activity[];
          setActivities(available);
          if (userId) void cacheActivityCatalog(userId, available).catch(() => {});
        }
      } catch (cause) {
        if (active) setError(publicErrorMessage(cause, 'session'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    if (activities.length === 0) return;
    setFormDraft((current) => (
      activities.some((activity) => activity.id === current.activityTypeId)
        ? current
        : { ...current, activityTypeId: activities[0].id }
    ));
  }, [activities]);

  async function saveDraftNow() {
    if (!user?.id || !draftReady || busy || queued || completedRef.current || localConflict) return;
    const userId = user.id;
    const revision = draftRevisionRef.current;
    setDraftStatus('saving');
    writeQueueRef.current = writeQueueRef.current.catch(() => {}).then(async () => {
      if (completedRef.current || currentUserRef.current !== userId || revision !== draftRevisionRef.current) return;
      await persistDraft(formDraft, userId);
    });
    try {
      await writeQueueRef.current;
      if (currentUserRef.current === userId && !completedRef.current && revision === draftRevisionRef.current) {
        setDraftStatus('saved');
      }
    } catch {
      if (currentUserRef.current === userId && revision === draftRevisionRef.current) setDraftStatus('unavailable');
    }
  }

  async function discardUnfinishedDraft() {
    if (!user?.id || !draftReady || busy || queued || localConflict) return;
    if (!window.confirm('Effacer le brouillon de cette activité sur cet appareil ? Cette action ne supprime aucune activité déjà enregistrée sur le serveur.')) return;

    const userId = user.id;
    completedRef.current = true;
    draftRevisionRef.current += 1;
    setBusy(true);
    try {
      await writeQueueRef.current.catch(() => {});
      if (currentUserRef.current !== userId) return;
      const removed = await removeDraftGuarded(spontaneousFormDraftId(userId), userId, draftTokenRef.current);
      if (removed === 'conflict') {
        setLocalConflict(true);
        setError('Ce brouillon a changé dans un autre onglet. La copie récente n’a pas été supprimée.');
        return;
      }
      if (removed !== 'deleted') throw new Error('local_draft_privacy_changed');
      draftTokenRef.current = null;
      setFormDraft({
        clientRequestId: crypto.randomUUID(),
        activityTypeId: activities[0]?.id ?? '',
        startedAt: toLocalDateTimeInput(new Date()),
        duration: '', distance: '', feeling: '',
      });
      editedRef.current = false;
      setDraftStatus(null);
      setFallbackInput(null);
      setError(null);
    } catch {
      setDraftStatus('unavailable');
      setError('Impossible de retirer le brouillon local. Vous pouvez réessayer sans perdre cette saisie.');
    } finally {
      completedRef.current = false;
      setBusy(false);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draftReady || busy || queued || fallbackInput || localConflict) return;

    const startDate = new Date(formDraft.startedAt);
    if (!formDraft.startedAt || !Number.isFinite(startDate.getTime())) {
      setError('Indiquez une date et une heure de début valides.');
      return;
    }
    if (startDate.getTime() > Date.now() + 5 * 60 * 1000) {
      setError('Le début de l’activité ne peut pas être dans le futur.');
      return;
    }

    const input: CreateSpontaneousSessionInput = {
      activityTypeId: formDraft.activityTypeId,
      actualStartedAt: startDate.toISOString(),
      clientRequestId: formDraft.clientRequestId,
      actualDurationMinutes: formDraft.duration === '' ? undefined : Number(formDraft.duration),
      actualDistanceMeters: formDraft.distance === '' ? undefined : Number(formDraft.distance),
      feelingScore: formDraft.feeling === '' ? undefined : Number(formDraft.feeling),
    };

    setBusy(true);
    setError(null);
    setFallbackInput(null);

    try {
      if (!user) {
        setError('Connexion requise pour enregistrer cette activité.');
        return;
      }
      if (!(await isDraftRevisionCurrent(spontaneousFormDraftId(user.id), user.id, draftTokenRef.current))) {
        setLocalConflict(true);
        setError('Le brouillon a changé dans un autre onglet. Aucune activité n’a été envoyée.');
        return;
      }
      if (!navigator.onLine) {
        await queueOfflineMutation(user.id, {
          kind: 'create_spontaneous_session',
          payload: input,
        });
        await clearFinishedDraft(user.id);
        setNeedsServerVerification(false);
        setQueued(true);
        return;
      }

      const result = await createSpontaneousSession(supabase, input);
      if (result.error) {
        if (isUncertainNetworkFailure(result.error)) setFallbackInput(input);
        setError(publicErrorMessage(result.error, 'session'));
        return;
      }

      const row = confirmedRpcRow(result.data);
      if (!row) {
        setFallbackInput(input);
        setError('Le serveur n’a pas confirmé la création de cette activité. Conservez la tentative initiale si la réponse reste incertaine.');
        return;
      }

      await clearFinishedDraft(user?.id);
      navigate(`/seances/${row.id}`, { replace: true });
    } catch (cause) {
      if (isUncertainNetworkFailure(cause)) setFallbackInput(input);
      setError(publicErrorMessage(cause, 'session'));
    } finally {
      setBusy(false);
    }
  }

  async function saveFailedAttemptLocally() {
    if (!fallbackInput || !user || busy || queued || localConflict) return;
    setBusy(true);
    setError(null);
    try {
      if (!(await isDraftRevisionCurrent(spontaneousFormDraftId(user.id), user.id, draftTokenRef.current))) {
        setLocalConflict(true);
        setError('Le brouillon a changé dans un autre onglet. Aucun nouvel envoi n’a été mis en file.');
        return;
      }
      await saveUncertainSubmissionLocally(supabase, user.id, {
        kind: 'create_spontaneous_session',
        payload: fallbackInput,
      });
      await clearFinishedDraft(user.id);
      setFallbackInput(null);
      setNeedsServerVerification(true);
      setQueued(true);
    } catch (cause) {
      setError(publicErrorMessage(cause, 'session'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="spontaneous-title">
      <h1 id="spontaneous-title">Ajouter une activité spontanée</h1>
      <p>Cette activité n’avait pas besoin d’être prévue à l’avance pour compter dans votre suivi.</p>
      <p>Avant envoi, votre brouillon reste uniquement sur cet appareil, est nettoyé après sept jours et est supprimé après enregistrement ou déconnexion.</p>
      {!navigator.onLine && activities.length > 0 ? <p>Liste des activités retrouvée sur cet appareil ; l’enregistrement reste local tant que la connexion est absente.</p> : null}
      <p><Link to="/semaine">Retour à ma semaine</Link></p>

      {loading ? <p role="status">Chargement des activités…</p> : null}
      {!draftReady ? <p role="status">Recherche d’un brouillon local…</p> : null}
      {!loading && activities.length === 0 ? <p>Aucune activité disponible hors ligne. Consultez cette page une fois avec une connexion pour enregistrer votre liste locale.</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      {draftStatus === 'restored' ? <p role="status">Votre brouillon d’activité a été récupéré sur cet appareil.</p> : null}
      {draftStatus === 'saving' ? <p role="status">Enregistrement du brouillon local…</p> : null}
      {draftStatus === 'saved' ? <p role="status">Brouillon d’activité enregistré sur cet appareil.</p> : null}
      {draftStatus === 'unavailable' ? <p role="status">La sauvegarde du brouillon local est indisponible. Évitez de quitter cette page avant d’avoir enregistré l’activité.</p> : null}
      {localConflict ? <div>
        <p role="alert">Ce brouillon a été modifié dans un autre onglet. Aucune copie plus récente ne sera écrasée depuis cette page.</p>
        <button type="button" disabled={busy} onClick={() => {
          if (!user?.id || !window.confirm('Recharger le dernier brouillon local ? Les champs non sauvegardés ici seront perdus.')) return;
          const userId = user.id;
          draftRevisionRef.current += 1;
          editedRef.current = false;
          void getDraft(spontaneousFormDraftId(userId), userId).then((stored) => {
            if (currentUserRef.current !== userId) return;
            const restored = readSpontaneousFormDraft(stored?.kind === 'spontaneous_session' ? stored.payload : null);
            draftTokenRef.current = stored?.revisionToken ?? null;
            if (restored) setFormDraft(restored);
            setLocalConflict(false);
            setDraftStatus(restored ? 'restored' : null);
          }).catch(() => setDraftStatus('unavailable'));
        }}>Recharger le brouillon de cet appareil</button>
      </div> : null}

      {queued ? <p role="status">{needsServerVerification
        ? 'Tentative conservée sur cet appareil. Vérifiez sa présence sur le serveur dans le suivi de synchronisation : aucun nouvel envoi automatique ne sera effectué.'
        : 'Activité conservée sur cet appareil. Elle sera envoyée au retour de la connexion.'}</p> : null}
      {fallbackInput && !queued ? <div>
        <p>Le serveur n’a pas confirmé cette tentative. Elle a peut-être été enregistrée malgré la coupure. Vous pouvez conserver exactement cette tentative sur cet appareil, avec le même identifiant, pour vérifier sa présence sur le serveur avant de décider quoi faire. Aucun second envoi automatique ne sera déclenché.</p>
        <button type="button" disabled={busy} onClick={() => void saveFailedAttemptLocally()}>
          Conserver cette tentative sur cet appareil
        </button>
      </div> : null}

      {!loading ? (
        <form onSubmit={onSubmit} aria-busy={busy}>
          <p>
            <label>
              Activité{' '}
              <select name="activityTypeId" required value={formDraft.activityTypeId}
                onChange={(event) => changeDraft({ activityTypeId: event.target.value })}
                disabled={busy || queued || activities.length === 0}>
                {activities.map((activity) => (
                  <option key={activity.id} value={activity.id}>{activity.label}</option>
                ))}
              </select>
            </label>
          </p>
          <p>
            <label>
              Début de l’activité{' '}
              <input
                type="datetime-local"
                name="actualStartedAt"
                value={formDraft.startedAt}
                max={toLocalDateTimeInput(new Date())}
                onChange={(event) => changeDraft({ startedAt: event.target.value })}
                required
                disabled={busy || queued}
              />
            </label>
          </p>
          <p><label>Durée réelle (min) <input type="number" min={1} max={10080} name="duration" value={formDraft.duration} onChange={(event) => changeDraft({ duration: event.target.value })} disabled={busy || queued} /></label></p>
          <p><label>Distance réelle (m) <input type="number" min={1} max={10000000} name="distance" value={formDraft.distance} onChange={(event) => changeDraft({ distance: event.target.value })} disabled={busy || queued} /></label></p>
          <p><label>Ressenti après la séance (-5 à +5) <input type="number" min={-5} max={5} name="feeling" value={formDraft.feeling} onChange={(event) => changeDraft({ feeling: event.target.value })} disabled={busy || queued} /></label></p>
          <button type="submit" disabled={!draftReady || busy || queued || Boolean(fallbackInput) || localConflict || activities.length === 0}>
            {queued ? (needsServerVerification ? 'Activité à vérifier sur le serveur' : 'Activité en attente de synchronisation') : busy ? 'Enregistrement…' : 'Enregistrer l’activité'}
          </button>
          {' '}
          <button type="button" disabled={busy || queued || !draftReady || localConflict} onClick={() => void saveDraftNow()}>
            Enregistrer le brouillon maintenant
          </button>
          {' '}
          <button type="button" disabled={busy || queued || !draftReady || localConflict} onClick={() => void discardUnfinishedDraft()}>
            Effacer le brouillon d’activité
          </button>
        </form>
      ) : null}
    </section>
  );
}
