import { ChevronRightIcon, LoadingState } from '@myrte/ui';
import { Link } from '../app/Link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { findOwnWeeklyReviewReceipt, getWeeklyReviews, submitWeeklyReview } from '@myrte/database';
import type { SubmitWeeklyReviewInput } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { formatDayLabel } from '../lib/format-planned';
import { publicErrorMessage } from '../lib/user-errors';
import { confirmedOwnWeeklyReviewReceipt } from '../lib/read-only-receipt';
import { useAuth } from '../auth/AuthProvider';
import { authSessionInstanceKey } from '../lib/auth-session-instance';
import { isValidReviewWeek } from '../week/review-week';
import { inspectLocalDraft } from '../offline/draft-restore-validation';
import { isOfflineMutationIdentityCollision, queueOfflineMutation } from '../offline/mutations';
import {
  isUncertainNetworkFailure,
  saveUncertainSubmissionLocally,
} from '../offline/network-fallback';
import { isConfirmedOfflineReplay } from '../offline/replay-confirmation';
import {
  clearExpiredLocalData,
  getDraft,
  isDraftRevisionCurrent,
  removeDraftGuarded,
  saveDraftGuarded,
} from '../offline/drafts';
import {
  readWeeklyReviewFormDraft,
  weeklyReviewDraftToInput,
  weeklyReviewFormDraftId,
  type WeeklyReviewFormDraft,
} from '../offline/weekly-review-form-draft';
import { getWeeklyReviewQueueState } from '../offline/weekly-review-queue';
import type { OfflineMutationStatus } from '../offline/drafts';
import { requireOwnWeeklyReviews, type WeeklyReviewReadRow } from '../week/weekly-reviews-read';

type WeeklyReviewRow = WeeklyReviewReadRow;

const changeLabels: Record<WeeklyReviewRow['wants_change'], string> = {
  yes: 'Oui',
  no: 'Non',
  unsure: 'Je ne sais pas encore',
};

function localIsoDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function currentMonday() {
  const now = new Date();
  const day = now.getDay() || 7;
  const monday = new Date(now);
  monday.setHours(12, 0, 0, 0);
  monday.setDate(now.getDate() - day + 1);
  return localIsoDate(monday);
}

export function WeeklyReviewsPage() {
  const { user, session } = useAuth();
  // Never render notes from the preceding Auth session while effects restart.
  // Use a credential-free opaque label; never interpolate a JWT in React keys.
  return (
    <AccountWeeklyReviewsPage
      key={`${user?.id ?? 'signed-out'}:${authSessionInstanceKey(session)}`}
    />
  );
}

function AccountWeeklyReviewsPage() {
  const { user, session: authSession } = useAuth();
  const maxWeek = currentMonday();
  const [reviews, setReviews] = useState<WeeklyReviewRow[]>([]);
  const [reviewsVerified, setReviewsVerified] = useState(false);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [selectedWeek, setSelectedWeek] = useState(maxWeek);
  const [reflection, setReflection] = useState('');
  const [wantsChange, setWantsChange] = useState<WeeklyReviewFormDraft['wantsChange']>(null);
  const [error, setError] = useState<string | null>(null);
  const [queuedMessage, setQueuedMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [fallbackInput, setFallbackInput] = useState<SubmitWeeklyReviewInput | null>(null);
  const [potentiallySent, setPotentiallySent] = useState(false);
  const [receiptStatus, setReceiptStatus] = useState<string | null>(null);
  const [draftReady, setDraftReady] = useState(false);
  const [draftStatus, setDraftStatus] = useState<
    'restored' | 'saving' | 'saved' | 'unavailable' | null
  >(null);
  const [draftConflict, setDraftConflict] = useState(false);
  const [queuedReview, setQueuedReview] = useState<{
    week: string;
    status: OfflineMutationStatus | 'checking' | 'unknown' | null;
    canRevise: boolean;
  } | null>(null);
  const [localConflictedWeeks, setLocalConflictedWeeks] = useState<Set<string>>(() => new Set());
  const localConflict = localConflictedWeeks.has(selectedWeek);
  const thisWeekQueued = queuedReview?.week === selectedWeek ? queuedReview.status : null;
  const canReviseQueuedWeek = queuedReview?.week === selectedWeek && queuedReview.canRevise;
  const queueBlocksSubmit = Boolean(thisWeekQueued) && !canReviseQueuedWeek;
  const [clientRequestId, setClientRequestId] = useState<string>(() => crypto.randomUUID());
  const [baselineUpdatedAt, setBaselineUpdatedAt] = useState<string | null>(null);
  const selectedWeekRef = useRef(selectedWeek);
  const editRevisionRef = useRef(0);
  const weekRevisionRef = useRef(new Map<string, number>());
  const weekTokenRef = useRef(new Map<string, string | null>());
  const editedRef = useRef(false);
  const draftLoadVersionRef = useRef(0);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const activeUserRef = useRef<string | null>(user?.id ?? null);
  const activeSessionRef = useRef(authSession);
  activeSessionRef.current = authSession;
  const mountedRef = useRef(true);
  const requestVersionRef = useRef(0);
  const queueCheckVersionRef = useRef(0);
  const submitLockRef = useRef(false);
  const remoteDispatchRef = useRef(false);

  async function sameReviewSession(owner: string, token: string) {
    if (
      !owner ||
      !token ||
      activeUserRef.current !== owner ||
      activeSessionRef.current?.access_token !== token
    )
      return false;
    try {
      const result = await supabase.auth.getSession();
      return (
        !result.error &&
        activeUserRef.current === owner &&
        activeSessionRef.current?.access_token === token &&
        result.data.session?.user.id === owner &&
        result.data.session.access_token === token
      );
    } catch {
      return false;
    }
  }

  async function refreshQueuedReview(week: string) {
    const version = ++queueCheckVersionRef.current;
    const userId = user?.id;
    if (!userId) return;
    if (
      activeUserRef.current === userId &&
      selectedWeekRef.current === week &&
      version === queueCheckVersionRef.current
    ) {
      setQueuedReview({ week, status: 'checking', canRevise: false });
    }
    try {
      const queued = await getWeeklyReviewQueueState(userId, week);
      if (
        activeUserRef.current === userId &&
        selectedWeekRef.current === week &&
        version === queueCheckVersionRef.current
      ) {
        setQueuedReview({
          week,
          status: queued?.status ?? null,
          canRevise: queued?.canReviseBeforeFirstDispatch ?? false,
        });
      }
    } catch {
      if (
        activeUserRef.current === userId &&
        selectedWeekRef.current === week &&
        version === queueCheckVersionRef.current
      ) {
        setError(
          'Impossible de vérifier si un bilan de cette semaine est déjà en attente sur cet appareil.',
        );
        // An unverified local state must never be taken as permission
        // to send another submission with a new idempotency key.
        setQueuedReview({ week, status: 'unknown', canRevise: false });
      }
    }
  }

  function draftSnapshot(week = selectedWeek): WeeklyReviewFormDraft {
    return {
      weekStart: week,
      reflection,
      wantsChange,
      clientRequestId,
      expectedUpdatedAt: baselineUpdatedAt,
      potentiallySent,
    };
  }

  function persistSnapshot(snapshot: WeeklyReviewFormDraft, revision: number) {
    const userId = user?.id;
    if (!userId) return Promise.resolve();
    writeQueueRef.current = writeQueueRef.current
      .catch(() => {})
      .then(async () => {
        if (
          activeUserRef.current !== userId ||
          (weekRevisionRef.current.get(snapshot.weekStart) ?? revision) !== revision
        )
          return;
        if (localConflictedWeeks.has(snapshot.weekStart)) return;
        const outcome = await saveDraftGuarded(
          {
            id: weeklyReviewFormDraftId(userId, snapshot.weekStart),
            userId,
            kind: 'weekly_review',
            payload: snapshot,
          },
          weekTokenRef.current.get(snapshot.weekStart) ?? null,
        );
        if (outcome.status === 'saved') {
          weekTokenRef.current.set(snapshot.weekStart, outcome.revisionToken);
          return;
        }
        if (outcome.status === 'conflict') {
          setLocalConflictedWeeks((current) => new Set(current).add(snapshot.weekStart));
          throw new Error('weekly_review_draft_changed_elsewhere');
        }
        throw new Error('local_draft_privacy_changed');
      });
    return writeQueueRef.current;
  }

  async function restoreWeek(week: string, serverRows: WeeklyReviewRow[] = reviews) {
    const version = ++draftLoadVersionRef.current;
    const revision = editRevisionRef.current;
    const userId = user?.id;
    setDraftReady(false);
    setQueuedReview(null);
    void refreshQueuedReview(week);
    let recovered: WeeklyReviewFormDraft | null = null;
    let recoveredToken: string | null = null;
    let storageUnavailable = false;
    try {
      if (userId) {
        await clearExpiredLocalData();
        const stored = await getDraft(weeklyReviewFormDraftId(userId, week), userId);
        const inspected = inspectLocalDraft(
          stored,
          'weekly_review',
          readWeeklyReviewFormDraft,
          (draft) => draft.weekStart === week,
        );
        recoveredToken = stored?.revisionToken ?? null;
        if (inspected.status === 'unreadable') {
          // Do not synthesize a fresh sendable draft over an unknown payload.
          setLocalConflictedWeeks((current) => new Set(current).add(week));
          storageUnavailable = true;
        }
        if (inspected.status === 'restored') recovered = inspected.draft;
      }
    } catch {
      storageUnavailable = true;
      // Do not allow another request if the queue/draft cannot be inspected.
      if (userId) setLocalConflictedWeeks((current) => new Set(current).add(week));
    }
    if (
      !mountedRef.current ||
      version !== draftLoadVersionRef.current ||
      selectedWeekRef.current !== week
    )
      return;
    weekTokenRef.current.set(week, recoveredToken);
    const existing = serverRows.find((review) => review.week_start === week);
    // The person started editing while IndexedDB was being read. Preserve
    // those edits and re-enable saving instead of leaving the form stuck.
    if (revision !== editRevisionRef.current) {
      setBaselineUpdatedAt(
        recovered ? recovered.expectedUpdatedAt : (existing?.updated_at ?? null),
      );
      setDraftReady(true);
      return;
    }
    if (recovered) {
      setPotentiallySent(Boolean(recovered.potentiallySent));
      setFallbackInput(recovered.potentiallySent ? weeklyReviewDraftToInput(recovered) : null);
      setReflection(recovered.reflection);
      setWantsChange(recovered.wantsChange);
      setClientRequestId(recovered.clientRequestId);
      setBaselineUpdatedAt(recovered.expectedUpdatedAt);
      setDraftConflict(recovered.expectedUpdatedAt !== (existing?.updated_at ?? null));
      setDraftStatus('restored');
    } else {
      setPotentiallySent(false);
      setFallbackInput(null);
      setReflection(existing?.helped_or_complicated_text ?? '');
      setWantsChange(existing?.wants_change ?? null);
      setClientRequestId(crypto.randomUUID());
      setBaselineUpdatedAt(existing?.updated_at ?? null);
      setDraftConflict(false);
      setDraftStatus(storageUnavailable ? 'unavailable' : null);
    }
    editedRef.current = false;
    setDraftReady(true);
  }

  function markEdited() {
    if (submitLockRef.current || potentiallySent || fallbackInput) return;
    editedRef.current = true;
    editRevisionRef.current += 1;
    weekRevisionRef.current.set(selectedWeekRef.current, editRevisionRef.current);
    if (fallbackInput) setClientRequestId(crypto.randomUUID());
    setFallbackInput(null);
    setQueuedMessage(null);
  }

  useEffect(() => {
    if (
      !draftReady ||
      !user?.id ||
      !editedRef.current ||
      localConflict ||
      remoteDispatchRef.current
    )
      return;
    const snapshot = draftSnapshot();
    const revision = editRevisionRef.current;
    const userId = user.id;
    let active = true;
    setDraftStatus('saving');
    const timer = setTimeout(() => {
      if (remoteDispatchRef.current) return;
      void persistSnapshot(snapshot, revision).then(
        () => {
          if (active && activeUserRef.current === userId && revision === editRevisionRef.current)
            setDraftStatus('saved');
        },
        () => {
          if (active && activeUserRef.current === userId && revision === editRevisionRef.current)
            setDraftStatus('unavailable');
        },
      );
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    draftReady,
    selectedWeek,
    reflection,
    wantsChange,
    clientRequestId,
    baselineUpdatedAt,
    potentiallySent,
    user?.id,
    localConflict,
  ]);

  async function saveDraftNow() {
    if (
      !draftReady ||
      !user?.id ||
      saving ||
      localConflict ||
      submitLockRef.current ||
      potentiallySent ||
      fallbackInput
    )
      return;
    const snapshot = draftSnapshot();
    const revision = editRevisionRef.current;
    const userId = user.id;
    setDraftStatus('saving');
    try {
      await persistSnapshot(snapshot, revision);
      if (
        activeUserRef.current === userId &&
        selectedWeekRef.current === snapshot.weekStart &&
        revision === editRevisionRef.current
      )
        setDraftStatus('saved');
    } catch {
      if (activeUserRef.current === userId) setDraftStatus('unavailable');
    }
  }

  async function finishDraft(week: string, owner: string, token: string): Promise<boolean> {
    if (!(await sameReviewSession(owner, token))) return false;
    editRevisionRef.current += 1;
    weekRevisionRef.current.set(week, editRevisionRef.current);
    editedRef.current = false;
    await writeQueueRef.current.catch(() => {});
    if (!(await sameReviewSession(owner, token))) return false;
    try {
      const result = await removeDraftGuarded(
        weeklyReviewFormDraftId(owner, week),
        owner,
        weekTokenRef.current.get(week) ?? null,
      );
      if (result === 'conflict') {
        setLocalConflictedWeeks((current) => new Set(current).add(week));
        setDraftStatus('unavailable');
        return false;
      }
      if (result !== 'deleted') throw new Error('local_draft_privacy_changed');
      weekTokenRef.current.delete(week);
      setDraftStatus(null);
      setDraftConflict(false);
      return true;
    } catch {
      setLocalConflictedWeeks((current) => new Set(current).add(week));
      setDraftStatus('unavailable');
      return false;
    }
  }

  async function refresh() {
    const requestVersion = ++requestVersionRef.current;
    const revisionAtStart = editRevisionRef.current;
    const owner = activeUserRef.current;
    const token = authSession?.access_token;
    if (!owner || !token) return;
    setReviewsLoading(true);
    setReviewsVerified(false);
    setReviewsError(null);
    try {
      if (!(await sameReviewSession(owner, token))) return;
      const result = await getWeeklyReviews(supabase);
      if (
        !mountedRef.current ||
        requestVersion !== requestVersionRef.current ||
        !(await sameReviewSession(owner, token))
      )
        return;
      if (result.error) {
        setReviews([]);
        setReviewsError(publicErrorMessage(result.error, 'weekly_review'));
        return;
      }
      // Only a confirmed owner-scoped array can unblock online submissions.
      // Null or a foreign/malformed row is not evidence of no existing review.
      const next = requireOwnWeeklyReviews(result.data, owner);
      setReviews(next);
      setReviewsVerified(true);
      // A delayed server response must not overwrite text entered locally.
      if (
        revisionAtStart === editRevisionRef.current &&
        !remoteDispatchRef.current &&
        !localConflictedWeeks.has(selectedWeekRef.current)
      ) {
        await restoreWeek(selectedWeekRef.current, next);
      }
    } catch (cause) {
      if (
        mountedRef.current &&
        requestVersion === requestVersionRef.current &&
        activeUserRef.current === owner
      ) {
        setReviews([]);
        setReviewsError(publicErrorMessage(cause, 'weekly_review'));
      }
    } finally {
      if (
        mountedRef.current &&
        requestVersion === requestVersionRef.current &&
        activeUserRef.current === owner
      )
        setReviewsLoading(false);
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    activeUserRef.current = user?.id ?? null;
    weekTokenRef.current.clear();
    setLocalConflictedWeeks(new Set());
    setQueuedReview(null);
    void restoreWeek(selectedWeekRef.current);
    void refresh();
    return () => {
      mountedRef.current = false;
      activeUserRef.current = null;
      draftLoadVersionRef.current += 1;
      requestVersionRef.current += 1;
      queueCheckVersionRef.current += 1;
    };
  }, [user?.id]);

  const selectedReview = useMemo(
    () => reviews.find((review) => review.week_start === selectedWeek) ?? null,
    [reviews, selectedWeek],
  );

  function selectWeek(weekStart: string) {
    if (saving || submitLockRef.current) return;
    if (editedRef.current && user?.id) {
      void persistSnapshot(draftSnapshot(), editRevisionRef.current).catch(() => {});
    }
    selectedWeekRef.current = weekStart;
    editRevisionRef.current += 1;
    weekRevisionRef.current.set(weekStart, editRevisionRef.current);
    editedRef.current = false;
    setSelectedWeek(weekStart);
    setError(null);
    setQueuedMessage(null);
    setFallbackInput(null);
    setPotentiallySent(false);
    setReceiptStatus(null);
    void restoreWeek(weekStart, reviews);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !draftReady ||
      saving ||
      fallbackInput ||
      potentiallySent ||
      draftConflict ||
      localConflict ||
      queueBlocksSubmit ||
      submitLockRef.current
    )
      return;
    if (!reviewsVerified && navigator.onLine) {
      setError(
        'Impossible de vérifier les bilans déjà enregistrés. Rechargez la liste avant un envoi en ligne.',
      );
      return;
    }

    if (!isValidReviewWeek(selectedWeek, maxWeek)) {
      setError('Choisissez un lundi valide, sans dépasser la semaine actuelle.');
      return;
    }
    const snapshot = draftSnapshot();
    const input = weeklyReviewDraftToInput(snapshot);
    if (!input) {
      setError(
        'Répondez à « Souhaitez-vous essayer de changer quelque chose ? » pour enregistrer.',
      );
      return;
    }
    const owner = user?.id;
    const token = authSession?.access_token;
    const revision = editRevisionRef.current;
    if (!owner || !token) {
      setError('Connexion requise pour enregistrer ce bilan.');
      return;
    }

    submitLockRef.current = true;
    remoteDispatchRef.current = true;
    let onlineIntentStarted = false;
    setSaving(true);
    setError(null);
    setFallbackInput(null);
    try {
      if (!(await sameReviewSession(owner, token))) return;

      // This write is in the same sequential queue as the 250 ms autosave.
      await persistSnapshot(snapshot, revision);
      if (
        !(await sameReviewSession(owner, token)) ||
        selectedWeekRef.current !== input.weekStart ||
        revision !== editRevisionRef.current
      )
        return;
      if (
        !(await isDraftRevisionCurrent(
          weeklyReviewFormDraftId(owner, input.weekStart),
          owner,
          weekTokenRef.current.get(input.weekStart) ?? null,
        ))
      ) {
        setLocalConflictedWeeks((current) => new Set(current).add(input.weekStart));
        setError('Le brouillon a changé dans un autre onglet. Ce bilan n’a pas été envoyé.');
        return;
      }

      const existingQueue = await getWeeklyReviewQueueState(owner, input.weekStart);
      if (!(await sameReviewSession(owner, token)) || selectedWeekRef.current !== input.weekStart)
        return;
      if (existingQueue && !existingQueue.canReviseBeforeFirstDispatch) {
        setQueuedReview({ week: input.weekStart, status: existingQueue.status, canRevise: false });
        setError(
          'Un bilan de cette semaine a déjà pu être envoyé. Vérifiez sa synchronisation avant une autre tentative.',
        );
        return;
      }
      if (existingQueue || !navigator.onLine) {
        await queueOfflineMutation(
          supabase,
          { ownerId: owner, accessToken: token },
          { kind: 'submit_weekly_review', payload: input },
          { expectedWeeklyReview: existingQueue?.actionSnapshot ?? null },
        );
        if (!(await sameReviewSession(owner, token)) || selectedWeekRef.current !== input.weekStart)
          return;
        setQueuedReview({ week: input.weekStart, status: 'pending', canRevise: true });
        if (!(await finishDraft(input.weekStart, owner, token))) {
          setError(
            'Ce bilan a été conservé ou accepté, mais sa suppression locale n’est pas confirmée. Le formulaire reste protégé.',
          );
          return;
        }
        if (!(await sameReviewSession(owner, token))) return;
        setClientRequestId(crypto.randomUUID());
        setQueuedMessage(
          existingQueue
            ? 'Bilan local mis à jour avant sa première synchronisation.'
            : 'Bilan conservé sur cet appareil. Il sera envoyé au retour de la connexion.',
        );
        return;
      }

      // An online reply can be lost after Supabase commits. Preserve the
      // exact original intent BEFORE dispatch; never infer failure from silence.
      onlineIntentStarted = true;
      await persistSnapshot({ ...snapshot, potentiallySent: true }, revision);
      if (!(await sameReviewSession(owner, token)) || selectedWeekRef.current !== input.weekStart)
        return;
      setPotentiallySent(true);
      // The write-ahead marker and its exact clientRequestId are persisted.
      // Recheck the Dexie compare-and-swap generation immediately before
      // dispatch: an edit in another tab invalidates this first attempt.
      if (
        !(await isDraftRevisionCurrent(
          weeklyReviewFormDraftId(owner, input.weekStart),
          owner,
          weekTokenRef.current.get(input.weekStart) ?? null,
        ))
      ) {
        setLocalConflictedWeeks((current) => new Set(current).add(input.weekStart));
        setError('Ce bilan a changé dans un autre onglet. Aucun nouvel envoi n’a été lancé.');
        return;
      }
      if (!(await sameReviewSession(owner, token))) return;

      const result = await submitWeeklyReview(supabase, input);
      if (!(await sameReviewSession(owner, token)) || selectedWeekRef.current !== input.weekStart)
        return;
      if (result.error) {
        if (isUncertainNetworkFailure(result.error)) {
          setFallbackInput(input);
        } else {
          // A definite rejection permits retry only after durable cleanup.
          try {
            await persistSnapshot(snapshot, revision);
          } catch {
            setFallbackInput(input);
            setError(
              'Le refus du serveur a été reçu, mais la protection locale n’a pas pu être effacée. Vérifiez ce bilan avant de réessayer.',
            );
            return;
          }
          if (!(await sameReviewSession(owner, token))) return;
          setPotentiallySent(false);
          onlineIntentStarted = false;
        }
        if (result.error.code === '40001') {
          setError(
            'Ce bilan a été modifié depuis son chargement. Rechargez les bilans avant de choisir quoi conserver.',
          );
        } else setError(publicErrorMessage(result.error, 'weekly_review'));
        return;
      }

      if (
        !isConfirmedOfflineReplay(
          { kind: 'submit_weekly_review', payload: input },
          result.data,
          owner,
        )
      ) {
        setFallbackInput(input);
        setError(
          'Le serveur n’a pas confirmé ce bilan. Vous pouvez conserver la tentative d’origine sur cet appareil.',
        );
        return;
      }
      if (!(await finishDraft(input.weekStart, owner, token))) {
        setError(
          'Ce bilan a été conservé ou accepté, mais sa suppression locale n’est pas confirmée. Le formulaire reste protégé.',
        );
        return;
      }
      if (!(await sameReviewSession(owner, token))) return;
      setPotentiallySent(false);
      setQueuedReview({ week: input.weekStart, status: null, canRevise: false });
      setClientRequestId(crypto.randomUUID());
      setQueuedMessage(null);
      remoteDispatchRef.current = false;
      await refresh();
    } catch (cause) {
      if (activeUserRef.current !== owner) return;
      if (isOfflineMutationIdentityCollision(cause)) {
        setError(
          'Un autre bilan de cette semaine est déjà en attente sur cet appareil. La tentative d’origine a été préservée. Vérifiez la synchronisation avant une nouvelle saisie.',
        );
        await refreshQueuedReview(input.weekStart);
      } else {
        if (onlineIntentStarted) setFallbackInput(input);
        setError(publicErrorMessage(cause, 'weekly_review'));
      }
    } finally {
      remoteDispatchRef.current = false;
      submitLockRef.current = false;
      if (activeUserRef.current === owner) setSaving(false);
    }
  }

  async function verifyOriginalReceipt() {
    if (!fallbackInput || !user?.id || saving || submitLockRef.current) return;
    const owner = user.id;
    const token = authSession?.access_token;
    if (!token) return;
    const original = fallbackInput;
    submitLockRef.current = true;
    setSaving(true);
    setReceiptStatus(null);
    try {
      if (!(await sameReviewSession(owner, token))) return;
      const result = await findOwnWeeklyReviewReceipt(
        supabase,
        owner,
        original.clientRequestId,
        original.weekStart,
      );
      if (
        !(await sameReviewSession(owner, token)) ||
        selectedWeekRef.current !== original.weekStart
      )
        return;
      if (result.error) {
        setReceiptStatus(
          'Impossible de vérifier ce bilan sur le serveur. La tentative est toujours protégée.',
        );
        return;
      }
      const row = confirmedOwnWeeklyReviewReceipt(
        result.data,
        owner,
        original.clientRequestId,
        original.weekStart,
      );
      if (!row) {
        setReceiptStatus(
          'Le serveur ne confirme pas encore ce bilan. Une réponse vide ne prouve pas un échec ; aucun nouvel envoi n’a été effectué.',
        );
        return;
      }
      if (!(await finishDraft(original.weekStart, owner, token))) {
        setError(
          'La tentative est peut-être déjà confirmée ou conservée, mais son brouillon local n’a pas pu être nettoyé.',
        );
        return;
      }
      if (!(await sameReviewSession(owner, token))) return;
      setPotentiallySent(false);
      setFallbackInput(null);
      setQueuedMessage(
        'Le bilan est confirmé sur le serveur avec l’identifiant de la tentative d’origine.',
      );
      await refresh();
    } catch {
      if (activeUserRef.current === owner) {
        setReceiptStatus('Vérification indisponible. Le brouillon initial reste protégé.');
      }
    } finally {
      submitLockRef.current = false;
      if (activeUserRef.current === owner) setSaving(false);
    }
  }

  async function saveFailedAttemptLocally() {
    if (
      !fallbackInput ||
      !user ||
      saving ||
      localConflict ||
      thisWeekQueued ||
      submitLockRef.current
    )
      return;
    const owner = user.id;
    const token = authSession?.access_token;
    if (!token) return;
    const original = fallbackInput;
    submitLockRef.current = true;
    setSaving(true);
    setError(null);
    try {
      if (!(await sameReviewSession(owner, token))) return;
      if (
        !(await isDraftRevisionCurrent(
          weeklyReviewFormDraftId(owner, original.weekStart),
          owner,
          weekTokenRef.current.get(original.weekStart) ?? null,
        ))
      ) {
        setLocalConflictedWeeks((current) => new Set(current).add(fallbackInput.weekStart));
        setError(
          'Le brouillon a changé dans un autre onglet. La tentative n’a pas été placée en file.',
        );
        return;
      }
      if (!(await sameReviewSession(owner, token))) return;
      await saveUncertainSubmissionLocally(
        supabase,
        owner,
        {
          kind: 'submit_weekly_review',
          payload: original,
        },
        token,
      );
      if (!(await sameReviewSession(owner, token))) return;
      setQueuedReview({ week: original.weekStart, status: 'failed', canRevise: false });
      if (!(await finishDraft(original.weekStart, owner, token))) {
        setError(
          'La tentative est peut-être déjà confirmée ou conservée, mais son brouillon local n’a pas pu être nettoyé.',
        );
        return;
      }
      if (!(await sameReviewSession(owner, token))) return;
      setFallbackInput(null);
      setPotentiallySent(false);
      setClientRequestId(crypto.randomUUID());
      setQueuedMessage(
        'Tentative de bilan conservée. Vérifiez son enregistrement dans le suivi de synchronisation : aucun second envoi automatique ne sera effectué.',
      );
    } catch (cause) {
      if (isOfflineMutationIdentityCollision(cause)) {
        setError(
          'Un bilan différent est déjà en attente pour cette semaine. Myrte ne l’a pas remplacé par la tentative incertaine. Sauvegardez vos saisies locales et vérifiez la synchronisation.',
        );
        await refreshQueuedReview(selectedWeek);
      } else {
        setError(publicErrorMessage(cause, 'weekly_review'));
      }
    } finally {
      submitLockRef.current = false;
      setSaving(false);
    }
  }

  async function discardCurrentWeekDraft() {
    if (
      !user?.id ||
      !draftReady ||
      saving ||
      localConflict ||
      potentiallySent ||
      fallbackInput ||
      submitLockRef.current
    )
      return;
    const owner = user.id;
    const token = authSession?.access_token;
    const week = selectedWeek;
    if (
      !token ||
      !window.confirm(
        'Effacer le brouillon de ce bilan sur cet appareil ? Aucun bilan déjà enregistré sur le serveur ne sera supprimé.',
      )
    )
      return;
    if (!(await sameReviewSession(owner, token)) || selectedWeekRef.current !== week) return;
    setSaving(true);
    editRevisionRef.current += 1;
    weekRevisionRef.current.set(week, editRevisionRef.current);
    editedRef.current = false;
    try {
      await writeQueueRef.current.catch(() => {});
      if (!(await sameReviewSession(owner, token)) || selectedWeekRef.current !== week) return;
      const result = await removeDraftGuarded(
        weeklyReviewFormDraftId(owner, week),
        owner,
        weekTokenRef.current.get(week) ?? null,
      );
      if (result === 'conflict') {
        setLocalConflictedWeeks((current) => new Set(current).add(selectedWeek));
        setError('Un autre onglet a enregistré un brouillon plus récent. Il n’a pas été effacé.');
        return;
      }
      if (result !== 'deleted') throw new Error('local_draft_privacy_changed');
      if (!(await sameReviewSession(owner, token)) || selectedWeekRef.current !== week) return;
      weekTokenRef.current.delete(week);
      const row = reviews.find((review) => review.week_start === week);
      setReflection(row?.helped_or_complicated_text ?? '');
      setWantsChange(row?.wants_change ?? null);
      setBaselineUpdatedAt(row?.updated_at ?? null);
      setClientRequestId(crypto.randomUUID());
      setDraftStatus(null);
      setDraftConflict(false);
      setFallbackInput(null);
      setPotentiallySent(false);
      setQueuedMessage(null);
      setError(null);
    } catch {
      setDraftStatus('unavailable');
      setError('Impossible d’effacer ce brouillon local. Réessayez sans quitter votre saisie.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="ak-page">
      <header className="ak-head">
        <h1 className="h1">Bilans</h1>
        <p className="lead">Deux questions pour faire le point sur la semaine.</p>
      </header>
      {!draftReady ? <p role="status">Recherche d’un brouillon local…</p> : null}
      {draftStatus === 'restored' ? (
        <p role="status">Brouillon de bilan récupéré pour cette semaine.</p>
      ) : null}
      {draftStatus === 'saving' ? <p role="status">Enregistrement du brouillon local…</p> : null}
      {draftStatus === 'saved' ? (
        <p role="status">Brouillon de bilan enregistré sur cet appareil.</p>
      ) : null}
      {draftStatus === 'unavailable' ? (
        <p role="status">La sauvegarde locale du brouillon n’a pas pu être confirmée.</p>
      ) : null}
      {localConflict ? (
        <div>
          <p role="alert">
            Le brouillon local ne peut pas être remplacé en sécurité (modification dans un autre
            onglet ou données illisibles). Aucun nouvel envoi ou effacement n’est autorisé tant
            qu’une relecture sûre n’a pas réussi.
          </p>
          <p>
            <Link to="/parametres/donnees">Exporter les données locales</Link> avant toute
            réparation si nécessaire.
          </p>
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              if (
                !window.confirm(
                  'Recharger le brouillon local récent ? Les champs non sauvegardés ici seront abandonnés.',
                )
              )
                return;
              editRevisionRef.current += 1;
              editedRef.current = false;
              setLocalConflictedWeeks((current) => {
                const next = new Set(current);
                next.delete(selectedWeekRef.current);
                return next;
              });
              void restoreWeek(selectedWeekRef.current, reviews);
            }}
          >
            Recharger le brouillon de cette semaine
          </button>
        </div>
      ) : null}
      {thisWeekQueued ? (
        <div>
          <p role="status">
            {thisWeekQueued === 'unknown'
              ? 'Impossible de vérifier si un bilan est déjà en attente sur cet appareil. Aucun nouvel envoi n’est autorisé tant que cette vérification échoue.'
              : thisWeekQueued === 'checking'
                ? 'Vérification des bilans déjà conservés sur cet appareil…'
                : canReviseQueuedWeek
                  ? 'Un bilan de cette semaine est conservé entièrement hors ligne et n’a pas encore été envoyé. Vous pouvez le modifier ; la prochaine sauvegarde remplacera uniquement cette copie locale.'
                  : thisWeekQueued === 'conflict' || thisWeekQueued === 'failed'
                    ? 'Un bilan de cette semaine existe déjà sur cet appareil mais sa synchronisation demande votre attention. Aucun nouveau bilan ne sera envoyé.'
                    : 'Un bilan de cette semaine est déjà en attente de synchronisation sur cet appareil. Pour éviter un doublon, le nouvel envoi est bloqué.'}
          </p>
          <p>
            Consultez le suivi de synchronisation et sauvegardez vos données locales si nécessaire.
          </p>
          <button
            type="button"
            disabled={saving}
            onClick={() => void refreshQueuedReview(selectedWeek)}
          >
            Vérifier l’état de ce bilan
          </button>
        </div>
      ) : null}
      {draftConflict ? (
        <p role="alert">
          Le serveur possède une version plus récente que celle du brouillon. Aucun nouvel envoi
          n’est autorisé tant que vous n’avez pas vérifié les deux versions. Vous pouvez sauvegarder
          votre brouillon local, ou l’abandonner pour reprendre la version du serveur.
        </p>
      ) : null}
      <form className="ak-form" onSubmit={onSubmit} aria-busy={saving}>
        <p>
          <label>
            Semaine du{' '}
            <input
              type="date"
              name="weekStart"
              value={selectedWeek}
              max={maxWeek}
              disabled={saving}
              onChange={(event) => selectWeek(event.target.value)}
              required
            />
          </label>
        </p>
        {selectedReview ? (
          <p role="status">
            Un bilan existe déjà pour cette semaine. L’enregistrement applique un contrôle de
            conflit avec la version de départ.
          </p>
        ) : null}
        <p>
          <label>
            Qu’est-ce qui vous a aidé ou compliqué la semaine ?{' '}
            <textarea
              name="reflection"
              rows={4}
              maxLength={2000}
              disabled={saving || potentiallySent || Boolean(fallbackInput)}
              value={reflection}
              onChange={(event) => {
                markEdited();
                setReflection(event.target.value);
              }}
            />
          </label>
        </p>
        <fieldset className="ak-outcomes">
          <legend>Souhaitez-vous essayer de changer quelque chose ?</legend>
          <label className="ak-choice">
            <input
              type="radio"
              name="wantsChange"
              value="yes"
              checked={wantsChange === 'yes'}
              disabled={saving || potentiallySent || Boolean(fallbackInput)}
              onChange={() => {
                markEdited();
                setWantsChange('yes');
              }}
            />
            <strong>Oui</strong>
          </label>
          <label className="ak-choice">
            <input
              type="radio"
              name="wantsChange"
              value="no"
              checked={wantsChange === 'no'}
              disabled={saving || potentiallySent || Boolean(fallbackInput)}
              onChange={() => {
                markEdited();
                setWantsChange('no');
              }}
            />
            <strong>Non</strong>
          </label>
          <label className="ak-choice">
            <input
              type="radio"
              name="wantsChange"
              value="unsure"
              checked={wantsChange === 'unsure'}
              disabled={saving || potentiallySent || Boolean(fallbackInput)}
              onChange={() => {
                markEdited();
                setWantsChange('unsure');
              }}
            />
            <strong>Je ne sais pas encore</strong>
          </label>
        </fieldset>
        {queuedMessage ? <p role="status">{queuedMessage}</p> : null}
        {fallbackInput ? (
          <div>
            <p role="status">
              Cette tentative est protégée contre la modification et la suppression tant qu’elle
              n’est pas conservée localement.
            </p>
            <p>
              Le serveur n’a pas confirmé cette tentative. Vous pouvez conserver exactement ce bilan
              sur cet appareil, sans en générer un nouveau.
            </p>
            {receiptStatus ? <p role="status">{receiptStatus}</p> : null}
            <button type="button" disabled={saving} onClick={() => void verifyOriginalReceipt()}>
              Vérifier sur le serveur, sans nouvel envoi
            </button>{' '}
            <button type="button" disabled={saving} onClick={() => void saveFailedAttemptLocally()}>
              Conserver cette tentative sur cet appareil
            </button>
          </div>
        ) : null}
        {error ? <p role="alert">{error}</p> : null}
        <button
          type="submit"
          className="btn now big"
          disabled={
            !draftReady ||
            saving ||
            Boolean(fallbackInput) ||
            potentiallySent ||
            draftConflict ||
            localConflict ||
            queueBlocksSubmit
          }
        >
          {saving
            ? 'Enregistrement…'
            : canReviseQueuedWeek
              ? 'Mettre à jour le bilan local'
              : selectedReview
                ? 'Mettre à jour le bilan'
                : 'Enregistrer le bilan'}
        </button>{' '}
        <div className="ak-quiet">
          <button
            type="button"
            className="link"
            disabled={
              !draftReady || saving || localConflict || potentiallySent || Boolean(fallbackInput)
            }
            onClick={() => void saveDraftNow()}
          >
            Enregistrer le brouillon maintenant
          </button>{' '}
          <button
            type="button"
            className="link"
            disabled={
              !draftReady || saving || localConflict || potentiallySent || Boolean(fallbackInput)
            }
            onClick={() => void discardCurrentWeekDraft()}
          >
            Effacer le brouillon du bilan
          </button>
        </div>
        <p className="ak-fine">
          Votre brouillon de bilan reste sur cet appareil pendant au maximum sept jours. Un
          brouillon de chaque semaine peut être repris sans écraser les autres.
        </p>
      </form>
      <h2 className="h3">Bilans enregistrés</h2>
      {reviewsLoading ? <LoadingState label="Chargement des bilans enregistrés…" /> : null}
      {!reviewsLoading && reviewsError ? (
        <div>
          <p role="alert">{reviewsError}</p>
          <p>
            Les bilans enregistrés n’ont pas pu être vérifiés. Cela ne signifie pas qu’il n’y en a
            aucun.
          </p>
          <button type="button" disabled={saving} onClick={() => void refresh()}>
            Réessayer le chargement des bilans
          </button>
        </div>
      ) : null}
      {!reviewsLoading && reviewsVerified && reviews.length === 0 ? (
        <p>Aucun bilan enregistré.</p>
      ) : null}
      {!reviewsLoading && reviewsVerified && reviews.length > 0 ? (
        <ul className="ak-list">
          {reviews.map((review) => (
            <li key={review.id}>
              <button
                type="button"
                className="ak-row"
                aria-label={`Semaine du ${formatDayLabel(review.week_start)} — ${changeLabels[review.wants_change]}`}
                disabled={saving}
                onClick={() => selectWeek(review.week_start)}
              >
                <span>
                  <strong>Semaine du {formatDayLabel(review.week_start)}</strong>
                  <small>Changer quelque chose : {changeLabels[review.wants_change]}</small>
                </span>
                <ChevronRightIcon size={18} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
