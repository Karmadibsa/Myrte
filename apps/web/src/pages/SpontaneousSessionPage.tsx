import { ChevronLeftIcon, LoadingState, ScaleSlider } from '@myrte/ui';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Link } from '../app/Link';
import {
  createSpontaneousSession,
  findOwnSessionReceipt,
  getSystemAndOwnActivityTypes,
} from '@myrte/database';
import type { CreateSpontaneousSessionInput } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { confirmedRpcRow } from '../lib/rpc-confirmation';
import { confirmedOwnSessionReceipt } from '../lib/read-only-receipt';
import { useAuth } from '../auth/AuthProvider';
import { authSessionInstanceKey } from '../lib/auth-session-instance';
import { isOfflineMutationIdentityCollision, queueOfflineMutation } from '../offline/mutations';
import {
  cacheActivityCatalog,
  cachedActivityCatalogSchema,
  readCachedActivityCatalog,
} from '../offline/activity-catalog';
import {
  clearExpiredLocalData,
  getDraft,
  isDraftRevisionCurrent,
  removeDraftGuarded,
  saveDraftGuarded,
} from '../offline/drafts';
import {
  readSpontaneousFormDraft,
  spontaneousDraftToCreateInput,
  spontaneousFormDraftId,
  type SpontaneousFormDraft,
} from '../offline/spontaneous-form-draft';
import { initialSpontaneousActivityChoice } from '../offline/spontaneous-activity-choice';
import { inspectLocalDraft } from '../offline/draft-restore-validation';
import { getPendingCreationRequestStatus } from '../offline/creation-queue';
import {
  isUncertainNetworkFailure,
  saveUncertainSubmissionLocally,
} from '../offline/network-fallback';
import { isConfirmedOfflineReplay } from '../offline/replay-confirmation';
import { ReplacePlanned } from '../session/ReplacePlanned';
import type { WeekSessionRow } from '../week/week-read-state';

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
  const { user, session } = useAuth();
  return (
    <AccountSpontaneousSessionPage
      key={`${user?.id ?? 'signed-out'}:${authSessionInstanceKey(session)}`}
    />
  );
}

function AccountSpontaneousSessionPage() {
  const { user, session: authSession } = useAuth();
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
  const [draftStatus, setDraftStatus] = useState<
    'restored' | 'saving' | 'saved' | 'unavailable' | null
  >(null);
  const editedRef = useRef(false);
  const draftRevisionRef = useRef(0);
  const completedRef = useRef(false);
  const currentUserRef = useRef<string | null>(user?.id ?? null);
  const authSessionRef = useRef(authSession);
  authSessionRef.current = authSession;
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const draftTokenRef = useRef<string | null>(null);
  const requestLockRef = useRef(false);
  const remoteDispatchRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queued, setQueued] = useState(false);
  const [needsServerVerification, setNeedsServerVerification] = useState(false);
  const [fallbackInput, setFallbackInput] = useState<CreateSpontaneousSessionInput | null>(null);
  const [receiptStatus, setReceiptStatus] = useState<string | null>(null);

  async function persistDraft(snapshot: SpontaneousFormDraft, userId: string) {
    const outcome = await saveDraftGuarded(
      {
        id: spontaneousFormDraftId(userId),
        userId,
        kind: 'spontaneous_session',
        payload: snapshot,
      },
      draftTokenRef.current,
    );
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
    if (requestLockRef.current || fallbackInput || formDraft.potentiallySent) return;
    draftRevisionRef.current += 1;
    editedRef.current = true;
    setFormDraft((current) => ({
      ...current,
      ...patch,
      // If the original request may have reached the server, a deliberate
      // edit starts a new intent instead of reusing a key with new payload.
      clientRequestId:
        fallbackInput || current.potentiallySent ? crypto.randomUUID() : current.clientRequestId,
      potentiallySent: false,
    }));
    setFallbackInput(null);
    setReceiptStatus(null);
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
          const inspected = inspectLocalDraft(
            stored,
            'spontaneous_session',
            readSpontaneousFormDraft,
          );
          if (active && !editedRef.current) draftTokenRef.current = stored?.revisionToken ?? null;
          if (active && !editedRef.current && inspected.status === 'unreadable') {
            // Local data exists, but it must not be overwritten by a new UUID.
            setLocalConflict(true);
            setDraftStatus('unavailable');
          }
          if (active && !editedRef.current && inspected.status === 'restored') {
            const restored = inspected.draft;
            setFormDraft(restored);
            if (restored.potentiallySent) {
              // Never treat a dispatched but unconfirmed RPC as unsent after F5.
              try {
                setFallbackInput(spontaneousDraftToCreateInput(restored));
              } catch {
                // Malformed dates remain local; never submit invalid values.
                setDraftStatus('unavailable');
                return;
              }
            }
            setDraftStatus('restored');
          }
        } catch {
          if (active) {
            // The previous request may still exist locally but be unreadable.
            setLocalConflict(true);
            setDraftStatus('unavailable');
          }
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
    if (
      !draftReady ||
      !user?.id ||
      !editedRef.current ||
      completedRef.current ||
      queued ||
      localConflict ||
      remoteDispatchRef.current
    )
      return;
    const userId = user.id;
    let active = true;
    const revision = draftRevisionRef.current;
    setDraftStatus('saving');
    const timer = setTimeout(() => {
      writeQueueRef.current = writeQueueRef.current
        .catch(() => {})
        .then(async () => {
          if (
            completedRef.current ||
            currentUserRef.current !== userId ||
            revision !== draftRevisionRef.current ||
            remoteDispatchRef.current
          )
            return;
          await persistDraft(formDraft, userId);
        });
      void writeQueueRef.current.then(
        () => {
          if (
            active &&
            !completedRef.current &&
            revision === draftRevisionRef.current &&
            currentUserRef.current === userId
          )
            setDraftStatus('saved');
        },
        () => {
          if (
            active &&
            !completedRef.current &&
            revision === draftRevisionRef.current &&
            currentUserRef.current === userId
          )
            setDraftStatus('unavailable');
        },
      );
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [draftReady, formDraft, user?.id, queued, localConflict]);

  async function persistBeforeDispatch(snapshot: SpontaneousFormDraft, owner: string) {
    const revision = draftRevisionRef.current;
    writeQueueRef.current = writeQueueRef.current
      .catch(() => {})
      .then(async () => {
        if (
          completedRef.current ||
          currentUserRef.current !== owner ||
          revision !== draftRevisionRef.current
        )
          return;
        await persistDraft(snapshot, owner);
      });
    await writeQueueRef.current;
    return (
      !completedRef.current &&
      currentUserRef.current === owner &&
      revision === draftRevisionRef.current
    );
  }

  async function sameSession(owner: string, token: string) {
    if (
      !owner ||
      !token ||
      currentUserRef.current !== owner ||
      authSessionRef.current?.access_token !== token
    )
      return false;
    try {
      const { data, error } = await supabase.auth.getSession();
      return (
        !error &&
        currentUserRef.current === owner &&
        authSessionRef.current?.access_token === token &&
        data.session?.user.id === owner &&
        data.session.access_token === token
      );
    } catch {
      return false;
    }
  }

  async function clearFinishedDraft(userId: string | undefined): Promise<boolean> {
    completedRef.current = true;
    draftRevisionRef.current += 1;
    await writeQueueRef.current.catch(() => {});
    if (!userId) return false;
    try {
      const result = await removeDraftGuarded(
        spontaneousFormDraftId(userId),
        userId,
        draftTokenRef.current,
      );
      if (result === 'conflict') {
        setLocalConflict(true);
        setDraftStatus('unavailable');
        return false;
      }
      if (result !== 'deleted') throw new Error('local_draft_privacy_changed');
      draftTokenRef.current = null;
      setDraftStatus(null);
      return true;
    } catch {
      // The write may already be committed on the server or in the queue.
      // Never unlock the initial request while its local copy is uncertain.
      setLocalConflict(true);
      setDraftStatus('unavailable');
      return false;
    }
  }

  useEffect(() => {
    let active = true;
    const userId = user?.id;
    if (userId) {
      void readCachedActivityCatalog(userId)
        .then((cached) => {
          if (active && cached) setActivities((current) => (current.length ? current : cached));
        })
        .catch(() => {});
    }
    void (async () => {
      try {
        const result = await getSystemAndOwnActivityTypes(supabase);
        if (!active) return;
        if (result.error) setError(publicErrorMessage(result.error, 'session'));
        else {
          const catalog = cachedActivityCatalogSchema.safeParse(result.data);
          if (!catalog.success) {
            // Keep already verified offline choices available for this user.
            setError('La liste des activités n’a pas pu être vérifiée.');
          } else {
            setActivities(catalog.data);
            if (userId) void cacheActivityCatalog(userId, catalog.data).catch(() => {});
          }
        }
      } catch (cause) {
        if (active) setError(publicErrorMessage(cause, 'session'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (
      activities.length === 0 ||
      !draftReady ||
      fallbackInput ||
      formDraft.potentiallySent ||
      queued ||
      localConflict ||
      requestLockRef.current
    )
      return;
    setFormDraft((current) => initialSpontaneousActivityChoice(current, activities));
  }, [activities, draftReady, fallbackInput, formDraft.potentiallySent, queued, localConflict]);

  async function saveDraftNow() {
    if (
      !user?.id ||
      !draftReady ||
      busy ||
      queued ||
      completedRef.current ||
      localConflict ||
      requestLockRef.current ||
      fallbackInput ||
      formDraft.potentiallySent
    )
      return;
    const userId = user.id;
    const revision = draftRevisionRef.current;
    setDraftStatus('saving');
    writeQueueRef.current = writeQueueRef.current
      .catch(() => {})
      .then(async () => {
        if (
          completedRef.current ||
          currentUserRef.current !== userId ||
          revision !== draftRevisionRef.current
        )
          return;
        await persistDraft(formDraft, userId);
      });
    try {
      await writeQueueRef.current;
      if (
        currentUserRef.current === userId &&
        !completedRef.current &&
        revision === draftRevisionRef.current
      ) {
        setDraftStatus('saved');
      }
    } catch {
      if (currentUserRef.current === userId && revision === draftRevisionRef.current)
        setDraftStatus('unavailable');
    }
  }

  async function discardUnfinishedDraft() {
    if (
      !user?.id ||
      !draftReady ||
      busy ||
      queued ||
      localConflict ||
      requestLockRef.current ||
      fallbackInput ||
      formDraft.potentiallySent
    )
      return;
    const userId = user.id;
    const token = authSession?.access_token;
    if (
      !token ||
      !window.confirm(
        'Effacer le brouillon de cette activité sur cet appareil ? Cette action ne supprime aucune activité déjà enregistrée sur le serveur.',
      )
    )
      return;
    // Another tab may sign out while a native confirmation stays open.
    if (!(await sameSession(userId, token))) return;
    completedRef.current = true;
    draftRevisionRef.current += 1;
    setBusy(true);
    try {
      await writeQueueRef.current.catch(() => {});
      if (!(await sameSession(userId, token))) return;
      const removed = await removeDraftGuarded(
        spontaneousFormDraftId(userId),
        userId,
        draftTokenRef.current,
      );
      if (removed === 'conflict') {
        setLocalConflict(true);
        setError(
          'Ce brouillon a changé dans un autre onglet. La copie récente n’a pas été supprimée.',
        );
        return;
      }
      if (removed !== 'deleted') throw new Error('local_draft_privacy_changed');
      draftTokenRef.current = null;
      setFormDraft({
        clientRequestId: crypto.randomUUID(),
        activityTypeId: activities[0]?.id ?? '',
        startedAt: toLocalDateTimeInput(new Date()),
        duration: '',
        distance: '',
        feeling: '',
      });
      editedRef.current = false;
      setDraftStatus(null);
      setFallbackInput(null);
      setError(null);
    } catch {
      setDraftStatus('unavailable');
      setError(
        'Impossible de retirer le brouillon local. Vous pouvez réessayer sans perdre cette saisie.',
      );
    } finally {
      completedRef.current = false;
      setBusy(false);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !draftReady ||
      busy ||
      queued ||
      fallbackInput ||
      formDraft.potentiallySent ||
      localConflict ||
      requestLockRef.current
    )
      return;

    const startDate = new Date(formDraft.startedAt);
    if (!formDraft.startedAt || !Number.isFinite(startDate.getTime())) {
      setError('Indiquez une date et une heure de début valides.');
      return;
    }
    if (startDate.getTime() > Date.now() + 5 * 60 * 1000) {
      setError('Le début de l’activité ne peut pas être dans le futur.');
      return;
    }

    if (!activities.some((activity) => activity.id === formDraft.activityTypeId)) {
      setError(
        'L’activité de ce brouillon n’est plus disponible. Choisissez une activité actuelle avant de l’enregistrer.',
      );
      return;
    }
    const input: CreateSpontaneousSessionInput = spontaneousDraftToCreateInput(formDraft);

    const owner = user?.id;
    const token = authSession?.access_token;
    if (!owner || !token) {
      setError('Connexion requise pour enregistrer cette activité.');
      return;
    }
    requestLockRef.current = true;
    remoteDispatchRef.current = true;
    let markedForDispatch = false;
    setBusy(true);
    setError(null);
    setFallbackInput(null);

    try {
      if (!(await sameSession(owner, token))) return;
      if (!(await persistBeforeDispatch(formDraft, owner))) return;
      if (!(await sameSession(owner, token))) return;
      if (!user) {
        setError('Connexion requise pour enregistrer cette activité.');
        return;
      }
      if (
        !(await isDraftRevisionCurrent(spontaneousFormDraftId(owner), owner, draftTokenRef.current))
      ) {
        setLocalConflict(true);
        setError('Le brouillon a changé dans un autre onglet. Aucune activité n’a été envoyée.');
        return;
      }
      if (!(await sameSession(owner, token))) return;
      // Never bypass an offline intent whose form survived a failed cleanup.
      let existingCreation: Awaited<ReturnType<typeof getPendingCreationRequestStatus>>;
      try {
        existingCreation = await getPendingCreationRequestStatus(
          owner,
          'create_spontaneous_session',
          input.clientRequestId,
        );
      } catch {
        setLocalConflict(true);
        setError(
          'Impossible de vérifier les activités en attente sur cet appareil. Aucun nouvel envoi n’a été lancé.',
        );
        return;
      }
      if (!(await sameSession(owner, token))) return;
      if (existingCreation !== null) {
        setLocalConflict(true);
        setError(
          'Cette activité existe déjà dans la file locale. Vérifiez la synchronisation avant un nouvel envoi.',
        );
        return;
      }
      if (!navigator.onLine) {
        await queueOfflineMutation(
          supabase,
          { ownerId: owner, accessToken: token },
          {
            kind: 'create_spontaneous_session',
            payload: input,
          },
        );
        if (!(await sameSession(owner, token))) return;
        if (!(await clearFinishedDraft(owner))) {
          setError(
            'La tentative a été conservée ou acceptée, mais le brouillon local n’a pas pu être nettoyé. Aucun autre envoi ne sera autorisé.',
          );
          return;
        }
        if (!(await sameSession(owner, token))) return;
        setNeedsServerVerification(false);
        setQueued(true);
        return;
      }

      // Write-ahead safety: mark the attempt before any online RPC.
      const guarded = { ...formDraft, potentiallySent: true };
      if (!(await persistBeforeDispatch(guarded, owner))) return;
      markedForDispatch = true;
      setFormDraft(guarded);
      if (!(await sameSession(owner, token))) {
        if (currentUserRef.current === owner) setFallbackInput(input);
        return;
      }
      if (
        !(await isDraftRevisionCurrent(spontaneousFormDraftId(owner), owner, draftTokenRef.current))
      ) {
        setLocalConflict(true);
        setError('Le brouillon a changé dans un autre onglet. Aucun nouvel envoi n’a été lancé.');
        return;
      }
      if (!(await sameSession(owner, token))) return;
      const result = await createSpontaneousSession(supabase, input);
      if (!(await sameSession(owner, token))) return;
      if (result.error) {
        if (isUncertainNetworkFailure(result.error)) {
          setFallbackInput(input);
        } else {
          // A definite server rejection permits a new intent only if the
          // persisted dispatch marker was safely acknowledged locally.
          if (!(await persistBeforeDispatch(formDraft, owner))) {
            if (currentUserRef.current === owner) {
              setFallbackInput(input);
              setError(
                'Impossible de lever le verrou local après le refus du serveur. Vérifiez l’activité avant un nouvel essai.',
              );
            }
            return;
          }
          if (currentUserRef.current !== owner) return;
          setFormDraft(formDraft);
        }
        setError(publicErrorMessage(result.error, 'session'));
        return;
      }

      if (!(await sameSession(owner, token))) return;
      const row = confirmedRpcRow(result.data);
      if (
        !row ||
        !isConfirmedOfflineReplay(
          { kind: 'create_spontaneous_session', payload: input },
          result.data,
          owner,
        )
      ) {
        setFallbackInput(input);
        setError(
          'Le serveur n’a pas confirmé la création de cette activité. Conservez la tentative initiale si la réponse reste incertaine.',
        );
        return;
      }

      if (!(await clearFinishedDraft(owner))) {
        setError(
          'La tentative a été conservée ou acceptée, mais le brouillon local n’a pas pu être nettoyé. Aucun autre envoi ne sera autorisé.',
        );
        return;
      }
      if (!(await sameSession(owner, token))) return;
      navigate(`/seances/${row.id}`, { replace: true });
    } catch (cause) {
      if (currentUserRef.current !== owner) return;
      if (markedForDispatch) setFallbackInput(input);
      setError(publicErrorMessage(cause, 'session'));
    } finally {
      remoteDispatchRef.current = false;
      requestLockRef.current = false;
      if (currentUserRef.current === owner) setBusy(false);
    }
  }

  /** La saisie continue sur la fiche de la séance prévue, qui garde ses propres protections. */
  async function replacePlannedSession(planned: WeekSessionRow) {
    const owner = user?.id;
    const token = authSession?.access_token;
    if (
      !owner ||
      !token ||
      !draftReady ||
      busy ||
      queued ||
      localConflict ||
      requestLockRef.current ||
      fallbackInput ||
      formDraft.potentiallySent
    )
      return;
    requestLockRef.current = true;
    setBusy(true);
    try {
      if (!(await sameSession(owner, token))) return;
      if (!(await clearFinishedDraft(owner))) return;
      if (!(await sameSession(owner, token))) return;
      navigate(`/seances/${planned.id}`, {
        state: {
          intent: 'replace',
          replacement: {
            // Sans aucune saisie, l'activité proposée par défaut n'est pas un choix.
            // Un brouillon repris contient un vrai choix, même si rien n'est retouché ici.
            activityTypeId:
              editedRef.current || draftStatus === 'restored' ? formDraft.activityTypeId : '',
            duration: formDraft.duration,
            distance: formDraft.distance,
            feeling: formDraft.feeling,
          },
          from: { to: '/semaine', label: 'Ma semaine' },
        },
      });
    } finally {
      requestLockRef.current = false;
      if (currentUserRef.current === owner) setBusy(false);
    }
  }

  async function verifyOriginalReceipt() {
    if (!fallbackInput || !user?.id || busy || queued || requestLockRef.current) return;
    const owner = user.id;
    const token = authSession?.access_token;
    if (!token) return;
    const originalRequestId = fallbackInput.clientRequestId;
    requestLockRef.current = true;
    setBusy(true);
    setReceiptStatus(null);
    try {
      if (!(await sameSession(owner, token))) return;
      const result = await findOwnSessionReceipt(supabase, owner, originalRequestId, 'spontaneous');
      if (!(await sameSession(owner, token))) return;
      if (result.error) {
        setReceiptStatus(
          'Vérification serveur indisponible. La tentative initiale reste protégée.',
        );
        return;
      }
      const receipt = confirmedOwnSessionReceipt(
        result.data,
        owner,
        originalRequestId,
        'spontaneous',
      );
      if (!receipt) {
        setReceiptStatus(
          'Cette vérification ne retrouve pas encore l’activité. Cela ne prouve pas que l’envoi a échoué : aucun nouvel envoi n’a été effectué.',
        );
        return;
      }
      if (!(await clearFinishedDraft(owner))) {
        setError(
          'La tentative a été conservée ou acceptée, mais le brouillon local n’a pas pu être nettoyé. Aucun autre envoi ne sera autorisé.',
        );
        return;
      }
      if (!(await sameSession(owner, token))) return;
      navigate(`/seances/${receipt.id}`, { replace: true });
    } catch {
      if (currentUserRef.current === owner) {
        setReceiptStatus(
          'Vérification impossible pour le moment. Le brouillon d’origine reste conservé.',
        );
      }
    } finally {
      requestLockRef.current = false;
      if (currentUserRef.current === owner) setBusy(false);
    }
  }

  async function saveFailedAttemptLocally() {
    if (!fallbackInput || !user || busy || queued || localConflict || requestLockRef.current)
      return;
    const owner = user.id;
    const token = authSession?.access_token;
    if (!token) return;
    requestLockRef.current = true;
    setBusy(true);
    setError(null);
    try {
      if (
        !(await isDraftRevisionCurrent(spontaneousFormDraftId(owner), owner, draftTokenRef.current))
      ) {
        setLocalConflict(true);
        setError(
          'Le brouillon a changé dans un autre onglet. Aucun nouvel envoi n’a été mis en file.',
        );
        return;
      }
      if (!(await sameSession(owner, token))) return;
      await saveUncertainSubmissionLocally(
        supabase,
        owner,
        {
          kind: 'create_spontaneous_session',
          payload: fallbackInput,
        },
        token,
      );
      if (!(await sameSession(owner, token))) return;
      if (!(await clearFinishedDraft(owner))) {
        setError(
          'La tentative a été conservée ou acceptée, mais le brouillon local n’a pas pu être nettoyé. Aucun autre envoi ne sera autorisé.',
        );
        return;
      }
      setFallbackInput(null);
      setNeedsServerVerification(true);
      setQueued(true);
    } catch (cause) {
      if (currentUserRef.current === owner) {
        setError(
          isOfflineMutationIdentityCollision(cause)
            ? 'Une tentative portant cet identifiant existe déjà sur cet appareil. Myrte n’a pas modifié sa version. Consultez le suivi de synchronisation avant toute autre action.'
            : publicErrorMessage(cause, 'session'),
        );
      }
    } finally {
      requestLockRef.current = false;
      if (currentUserRef.current === owner) setBusy(false);
    }
  }

  return (
    <section className="ak-page" aria-labelledby="spontaneous-title">
      <header className="ak-head">
        <Link className="ak-back" to="/semaine">
          <ChevronLeftIcon size={18} />
          Ma semaine
        </Link>
        <h1 id="spontaneous-title" className="h1">
          Ajouter une activité spontanée
        </h1>
        <p className="lead">Elle compte dans votre suivi, même sans avoir été prévue.</p>
      </header>
      {!navigator.onLine && activities.length > 0 ? (
        <p>
          Liste des activités retrouvée sur cet appareil ; l’enregistrement reste local tant que la
          connexion est absente.
        </p>
      ) : null}
      {loading ? <LoadingState label="Chargement des activités…" /> : null}
      {!draftReady ? <p role="status">Recherche d’un brouillon local…</p> : null}
      {!loading && activities.length === 0 ? (
        <p>
          Aucune activité disponible hors ligne. Consultez cette page une fois avec une connexion
          pour enregistrer votre liste locale.
        </p>
      ) : null}
      {error ? <p role="alert">{error}</p> : null}
      {draftStatus === 'restored' ? (
        <p role="status">Votre brouillon d’activité a été récupéré sur cet appareil.</p>
      ) : null}
      {draftStatus === 'unavailable' ? (
        <p role="status">
          La sauvegarde du brouillon local est indisponible. Évitez de quitter cette page avant
          d’avoir enregistré l’activité.
        </p>
      ) : null}
      {localConflict ? (
        <div>
          <p role="alert">
            Impossible de remplacer ce brouillon en sécurité : il peut avoir été modifié dans un
            autre onglet ou contenir des données illisibles. Aucun nouvel envoi ni effacement n’est
            autorisé.
          </p>
          <p>
            <Link to="/parametres/donnees">Exporter les données locales</Link> avant réparation si
            nécessaire.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (
                !user?.id ||
                !window.confirm(
                  'Recharger le dernier brouillon local ? Les champs non sauvegardés ici seront perdus.',
                )
              )
                return;
              const userId = user.id;
              draftRevisionRef.current += 1;
              editedRef.current = false;
              void getDraft(spontaneousFormDraftId(userId), userId)
                .then((stored) => {
                  if (currentUserRef.current !== userId) return;
                  const inspected = inspectLocalDraft(
                    stored,
                    'spontaneous_session',
                    readSpontaneousFormDraft,
                  );
                  draftTokenRef.current = stored?.revisionToken ?? null;
                  if (inspected.status === 'restored') {
                    setFormDraft(inspected.draft);
                    setLocalConflict(false);
                    if (inspected.draft.potentiallySent) {
                      try {
                        setFallbackInput(spontaneousDraftToCreateInput(inspected.draft));
                      } catch {
                        setLocalConflict(true);
                        setDraftStatus('unavailable');
                        return;
                      }
                    }
                    setDraftStatus('restored');
                  } else {
                    // A corrupt draft is still valuable user data. Reloading cannot
                    // turn it into an empty, writable draft with a new request ID.
                    setLocalConflict(inspected.status === 'unreadable');
                    setDraftStatus(inspected.status === 'unreadable' ? 'unavailable' : null);
                  }
                })
                .catch(() => setDraftStatus('unavailable'));
            }}
          >
            Recharger le brouillon de cet appareil
          </button>
        </div>
      ) : null}

      {queued ? (
        <p role="status">
          {needsServerVerification
            ? 'Tentative conservée sur cet appareil. Vérifiez sa présence sur le serveur dans le suivi de synchronisation : aucun nouvel envoi automatique ne sera effectué.'
            : 'Activité conservée sur cet appareil. Elle sera envoyée au retour de la connexion.'}
        </p>
      ) : null}
      {fallbackInput && !queued ? (
        <div>
          <p role="status">
            Cette tentative est protégée contre les modifications ou l’effacement jusqu’à sa
            conservation locale.
          </p>
          {receiptStatus ? <p role="status">{receiptStatus}</p> : null}
          <button
            type="button"
            disabled={busy || localConflict}
            onClick={() => void verifyOriginalReceipt()}
          >
            Vérifier sur le serveur, sans nouvel envoi
          </button>
          <p>
            Le serveur n’a pas confirmé cette tentative. Elle a peut-être été enregistrée malgré la
            coupure. Vous pouvez conserver exactement cette tentative sur cet appareil, avec le même
            identifiant, pour vérifier sa présence sur le serveur avant de décider quoi faire. Aucun
            second envoi automatique ne sera déclenché.
          </p>
          <button type="button" disabled={busy} onClick={() => void saveFailedAttemptLocally()}>
            Conserver cette tentative sur cet appareil
          </button>
        </div>
      ) : null}

      {!loading ? (
        <form className="ak-form" onSubmit={onSubmit} aria-busy={busy}>
          {user && draftReady ? (
            <ReplacePlanned
              ownerId={user.id}
              activities={activities}
              disabled={
                busy ||
                queued ||
                localConflict ||
                Boolean(fallbackInput) ||
                Boolean(formDraft.potentiallySent)
              }
              onReplace={(planned) => void replacePlannedSession(planned)}
            />
          ) : null}
          <div className="ak-pair">
            <label className="ak-wide">
              Activité{' '}
              <select
                name="activityTypeId"
                required
                value={formDraft.activityTypeId}
                onChange={(event) => changeDraft({ activityTypeId: event.target.value })}
                disabled={
                  busy ||
                  queued ||
                  Boolean(fallbackInput) ||
                  Boolean(formDraft.potentiallySent) ||
                  activities.length === 0
                }
              >
                {formDraft.activityTypeId &&
                !activities.some((activity) => activity.id === formDraft.activityTypeId) ? (
                  <option value={formDraft.activityTypeId}>
                    Activité devenue indisponible — choisissez-en une autre
                  </option>
                ) : null}
                {activities.map((activity) => (
                  <option key={activity.id} value={activity.id}>
                    {activity.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="ak-wide">
              Début de l’activité{' '}
              <input
                type="datetime-local"
                name="actualStartedAt"
                value={formDraft.startedAt}
                max={toLocalDateTimeInput(new Date())}
                onChange={(event) => changeDraft({ startedAt: event.target.value })}
                required
                disabled={
                  busy || queued || Boolean(fallbackInput) || Boolean(formDraft.potentiallySent)
                }
              />
            </label>
            <label>
              Durée réelle (min){' '}
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={10080}
                name="duration"
                value={formDraft.duration}
                onChange={(event) => changeDraft({ duration: event.target.value })}
                disabled={
                  busy || queued || Boolean(fallbackInput) || Boolean(formDraft.potentiallySent)
                }
              />
            </label>
            <label>
              Distance réelle (m){' '}
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={10000000}
                name="distance"
                value={formDraft.distance}
                onChange={(event) => changeDraft({ distance: event.target.value })}
                disabled={
                  busy || queued || Boolean(fallbackInput) || Boolean(formDraft.potentiallySent)
                }
              />
              {Number(formDraft.distance) >= 1000 ? (
                <small>soit {(Number(formDraft.distance) / 1000).toLocaleString('fr-FR')} km</small>
              ) : null}
            </label>
          </div>
          <fieldset
            className="ak-feeling"
            disabled={
              busy || queued || Boolean(fallbackInput) || Boolean(formDraft.potentiallySent)
            }
          >
            <legend>Ressenti après la séance</legend>
            <ScaleSlider
              min={-5}
              max={5}
              compact
              value={formDraft.feeling === '' ? null : Number(formDraft.feeling)}
              onChange={(value) => changeDraft({ feeling: String(value) })}
              label="Ressenti après la séance (-5 à +5)"
              lowLabel="−5 : très pénible"
              highLabel="+5 : très agréable"
              format={(value) => (value > 0 ? `+${value}` : String(value))}
            />
            {formDraft.feeling !== '' ? (
              <button type="button" className="link" onClick={() => changeDraft({ feeling: '' })}>
                Effacer le ressenti
              </button>
            ) : (
              <p className="ak-fine">Facultatif. Pas encore de réponse : touchez un chiffre.</p>
            )}
          </fieldset>
          <div className="ak-save">
            <button
              type="submit"
              className="btn now big"
              disabled={
                !draftReady ||
                busy ||
                queued ||
                Boolean(fallbackInput) ||
                Boolean(formDraft.potentiallySent) ||
                localConflict ||
                activities.length === 0 ||
                !activities.some((activity) => activity.id === formDraft.activityTypeId)
              }
            >
              {queued
                ? needsServerVerification
                  ? 'Activité à vérifier sur le serveur'
                  : 'Activité en attente de synchronisation'
                : busy
                  ? 'Enregistrement…'
                  : 'Enregistrer l’activité'}
            </button>
          </div>
          <details className="ak-draft">
            <summary>Mon brouillon</summary>
            <p className="ak-fine">
              Avant envoi, votre brouillon reste uniquement sur cet appareil, est nettoyé après sept
              jours et est supprimé après enregistrement ou déconnexion.
            </p>
            <div className="ak-quiet">
              <button
                type="button"
                className="link"
                disabled={
                  busy ||
                  queued ||
                  !draftReady ||
                  localConflict ||
                  Boolean(fallbackInput) ||
                  Boolean(formDraft.potentiallySent)
                }
                onClick={() => void saveDraftNow()}
              >
                Enregistrer le brouillon maintenant
              </button>
              <button
                type="button"
                className="link"
                disabled={
                  busy ||
                  queued ||
                  !draftReady ||
                  localConflict ||
                  Boolean(fallbackInput) ||
                  Boolean(formDraft.potentiallySent)
                }
                onClick={() => void discardUnfinishedDraft()}
              >
                Effacer le brouillon d’activité
              </button>
            </div>
          </details>
        </form>
      ) : null}
      {draftStatus === 'saving' ? <p role="status">Enregistrement du brouillon local…</p> : null}
      {draftStatus === 'saved' ? (
        <p role="status">Brouillon d’activité enregistré sur cet appareil.</p>
      ) : null}
    </section>
  );
}
