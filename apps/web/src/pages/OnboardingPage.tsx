import { safePostAuthDestination } from '../auth/redirect';
import { LoadingState } from '@myrte/ui';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { RhythmField } from '../profile/RhythmField';
import { SituationField } from '../profile/SituationField';
import { useLocation, useNavigate } from 'react-router';
import { completeOnboarding, getSystemAndOwnActivityTypes } from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import {
  clearExpiredLocalData,
  getDraft,
  isDraftRevisionCurrent,
  isLocalPrivacyAvailable,
  removeDraftGuarded,
  saveDraftGuarded,
} from '../offline/drafts';
import { supabase } from '../lib/supabase';
import { LOCAL_QUEUE_CHANGED_EVENT } from '../offline/queue-events';
import { toPublicActionError, type PublicActionError } from '../lib/user-errors';
import { authSessionInstanceKey } from '../lib/auth-session-instance';
import { inspectLocalDraft } from '../offline/draft-restore-validation';
import { cachedActivityCatalogSchema } from '../offline/activity-catalog';
import {
  currentOnboardingActivityCatalog,
  type ScopedOnboardingActivityCatalog,
} from '../onboarding/activity-catalog-state';
import {
  emptyOnboardingDraft,
  isOnboardingDraftVisible,
  onboardingDraftId,
  parseOnboardingSubmission,
  readOnboardingDraft,
  type OnboardingDraft,
} from '../onboarding/draft';

const STEPS = [
  { title: 'Faisons connaissance', lead: 'Deux réponses pour commencer. Tout reste modifiable.' },
  {
    title: 'Ce qui compte pour vous',
    lead: 'Avec vos mots. Vous pouvez laisser vide et y revenir.',
  },
  { title: 'Votre rythme', lead: 'Une estimation honnête vaut mieux qu’un idéal.' },
  { title: 'Vos activités', lead: 'Elles seront proposées en premier quand vous prévoyez.' },
] as const;
const LAST_STEP = STEPS.length - 1;

type DraftStatus = 'restored' | 'saving' | 'saved' | 'unavailable' | null;
export function OnboardingPage() {
  const { user, session } = useAuth();
  // An Auth refresh can replace the credential for the SAME user. Remount
  // private onboarding fields without putting the credential in a React key.
  return (
    <ScopedOnboardingPage key={`${user?.id ?? 'signed-out'}:${authSessionInstanceKey(session)}`} />
  );
}

function ScopedOnboardingPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, session: authSession } = useAuth();
  const userId = user?.id ?? null;
  const [draft, setDraft] = useState<OnboardingDraft>({ ...emptyOnboardingDraft });
  const [draftOwnerId, setDraftOwnerId] = useState<string | null>(null);
  const [draftReady, setDraftReady] = useState(false);
  const visibleDraftReady = isOnboardingDraftVisible(draftOwnerId, userId, draftReady);
  const [draftStatus, setDraftStatus] = useState<DraftStatus>(null);
  const [catalogState, setCatalogState] = useState<ScopedOnboardingActivityCatalog>({
    userId: null,
    status: 'loading',
    activities: [],
    error: null,
  });
  const [activityRefresh, setActivityRefresh] = useState(0);
  const {
    activities,
    status: activityStatus,
    error: activityError,
  } = currentOnboardingActivityCatalog(catalogState, userId);
  const [error, setError] = useState<PublicActionError | null>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string | undefined;
    situation?: string | undefined;
  }>({});
  useEffect(() => {
    // Le message reste visible au moment de l'erreur, même si le bouton est loin des champs.
    if (error) errorRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [error]);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(0);
  const stepTitleRef = useRef<HTMLHeadingElement>(null);

  function goToStep(next: number, focusSelector?: string) {
    setError(null);
    setStep(next);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0 });
      const target = focusSelector ? document.querySelector<HTMLElement>(focusSelector) : null;
      (target ?? stepTitleRef.current)?.focus({ preventScroll: !target });
    });
  }
  const [localConflict, setLocalConflict] = useState(false);

  const editedRef = useRef(false);
  const completedRef = useRef(false);
  const currentUserRef = useRef(userId);
  const currentAuthRef = useRef(authSession);
  currentAuthRef.current = authSession;
  const submitLockRef = useRef(false);

  async function sameOnboardingSession(owner: string, token: string): Promise<boolean> {
    if (
      !owner ||
      !token ||
      currentUserRef.current !== owner ||
      currentAuthRef.current?.access_token !== token
    )
      return false;
    try {
      const { data, error: authError } = await supabase.auth.getSession();
      return (
        !authError &&
        currentUserRef.current === owner &&
        currentAuthRef.current?.access_token === token &&
        data.session?.user.id === owner &&
        data.session.access_token === token
      );
    } catch {
      return false;
    }
  }
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveVersionRef = useRef(0);
  const draftTokenRef = useRef<string | null>(null);
  // A concurrent edit must block submission synchronously, even before React
  // renders its conflict banner after an asynchronous IndexedDB rejection.
  const localConflictRef = useRef(false);
  const conflictCheckVersionRef = useRef(0);

  useEffect(() => {
    let active = true;
    currentUserRef.current = userId;
    setDraftOwnerId(userId);
    editedRef.current = false;
    completedRef.current = false;
    setDraftReady(false);
    setDraftStatus(null);
    setLocalConflict(false);
    localConflictRef.current = false;
    draftTokenRef.current = null;
    conflictCheckVersionRef.current += 1;

    if (!userId)
      return () => {
        active = false;
      };

    void (async () => {
      try {
        await clearExpiredLocalData();
        const stored = await getDraft(onboardingDraftId(userId), userId);
        if (!active) return;
        const inspected = inspectLocalDraft(stored, 'onboarding', readOnboardingDraft);
        draftTokenRef.current = stored?.revisionToken ?? null;
        if (inspected.status === 'unreadable') {
          // An existing malformed draft may contain the only saved "why".
          // Never replace it with an empty onboarding form.
          localConflictRef.current = true;
          setLocalConflict(true);
          setDraftStatus('unavailable');
          return;
        }
        setDraft(inspected.status === 'restored' ? inspected.draft : { ...emptyOnboardingDraft });
        if (inspected.status === 'restored') setDraftStatus('restored');
      } catch {
        // Private browsing can disable IndexedDB. Onboarding itself must still work.
        if (active) setDraftStatus('unavailable');
      } finally {
        if (active) setDraftReady(true);
      }
    })();

    return () => {
      active = false;
      conflictCheckVersionRef.current += 1;
      // Prevent a queued local write from reviving the previous account's
      // draft when Auth changes or the form unmounts.
      if (currentUserRef.current === userId) currentUserRef.current = null;
      if (saveTimerRef.current !== null) clearTimeout(saveTimerRef.current);
    };
  }, [userId]);

  async function persistDraft(snapshot: OnboardingDraft, ownerId: string) {
    if (currentUserRef.current !== ownerId || completedRef.current) return;
    const result = await saveDraftGuarded(
      {
        id: onboardingDraftId(ownerId),
        userId: ownerId,
        kind: 'onboarding',
        payload: snapshot,
      },
      draftTokenRef.current,
    );
    if (currentUserRef.current !== ownerId || completedRef.current) return;
    if (result.status === 'saved') {
      draftTokenRef.current = result.revisionToken;
      return;
    }
    if (result.status === 'conflict') {
      localConflictRef.current = true;
      setLocalConflict(true);
      throw new Error('onboarding_draft_concurrent_change');
    }
    throw new Error('onboarding_draft_privacy_changed');
  }

  useEffect(() => {
    if (
      !visibleDraftReady ||
      !editedRef.current ||
      !userId ||
      completedRef.current ||
      localConflictRef.current ||
      localConflict
    )
      return;

    const version = ++saveVersionRef.current;
    let active = true;
    setDraftStatus('saving');
    const timer = setTimeout(() => {
      writeQueueRef.current = writeQueueRef.current
        .catch(() => {})
        .then(async () => {
          if (completedRef.current || currentUserRef.current !== userId) return;
          await persistDraft(draft, userId);
        });
      void writeQueueRef.current.then(
        () => {
          if (active && !completedRef.current && version === saveVersionRef.current) {
            setDraftStatus('saved');
          }
        },
        () => {
          if (active && !completedRef.current && version === saveVersionRef.current) {
            setDraftStatus('unavailable');
          }
        },
      );
    }, 200);
    saveTimerRef.current = timer;
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [draft, visibleDraftReady, userId, localConflict]);

  useEffect(() => {
    if (!userId || !visibleDraftReady) return;
    let active = true;
    const account = userId;

    const checkRemoteRevision = () => {
      if (completedRef.current || localConflictRef.current) return;
      const version = ++conflictCheckVersionRef.current;
      void (async () => {
        // Same-tab saves emit this event before the form receives its new
        // revision token. Join that save to avoid treating it as a conflict.
        await writeQueueRef.current.catch(() => {});
        if (
          !active ||
          version !== conflictCheckVersionRef.current ||
          currentUserRef.current !== account ||
          completedRef.current ||
          localConflictRef.current
        )
          return;
        try {
          const current = await isDraftRevisionCurrent(
            onboardingDraftId(account),
            account,
            draftTokenRef.current,
          );
          if (
            !active ||
            version !== conflictCheckVersionRef.current ||
            currentUserRef.current !== account ||
            completedRef.current
          )
            return;
          if (!current) {
            localConflictRef.current = true;
            setLocalConflict(true);
            setDraftStatus(null);
          }
        } catch {
          // No assertion of a conflict when IndexedDB is unavailable.
          if (
            active &&
            version === conflictCheckVersionRef.current &&
            currentUserRef.current === account
          )
            setDraftStatus('unavailable');
        }
      })();
    };

    window.addEventListener(LOCAL_QUEUE_CHANGED_EVENT, checkRemoteRevision);
    window.addEventListener('focus', checkRemoteRevision);
    return () => {
      active = false;
      conflictCheckVersionRef.current += 1;
      window.removeEventListener(LOCAL_QUEUE_CHANGED_EVENT, checkRemoteRevision);
      window.removeEventListener('focus', checkRemoteRevision);
    };
  }, [userId, visibleDraftReady]);

  useEffect(() => {
    let active = true;
    setCatalogState({ userId, status: 'loading', activities: [], error: null });
    if (!userId)
      return () => {
        active = false;
      };
    void getSystemAndOwnActivityTypes(supabase)
      .then(({ data, error: cause }) => {
        if (!active) return;
        if (cause) {
          setCatalogState({
            userId,
            status: 'error',
            activities: [],
            error: toPublicActionError(cause, 'activity_catalog').message,
          });
          return;
        }
        const catalog = cachedActivityCatalogSchema.safeParse(data);
        if (!catalog.success) {
          setCatalogState({
            userId,
            status: 'error',
            activities: [],
            error:
              'La liste des activités ne peut pas être vérifiée. Réessayez avant de terminer la configuration.',
          });
          return;
        }
        setCatalogState({
          userId,
          status: 'ready',
          activities: catalog.data,
          error: null,
        });
      })
      .catch((cause) => {
        if (!active) return;
        setCatalogState({
          userId,
          status: 'error',
          activities: [],
          error: toPublicActionError(cause, 'activity_catalog').message,
        });
      });
    return () => {
      active = false;
    };
  }, [activityRefresh, userId]);

  function updateDraft(patch: Partial<OnboardingDraft>) {
    if (localConflictRef.current || submitLockRef.current || completedRef.current) return;
    editedRef.current = true;
    setDraft((current) => ({ ...current, ...patch }));
  }

  async function saveForLater() {
    if (
      !visibleDraftReady ||
      !userId ||
      completedRef.current ||
      saving ||
      localConflictRef.current ||
      localConflict
    )
      return;
    if (saveTimerRef.current !== null) clearTimeout(saveTimerRef.current);
    const version = ++saveVersionRef.current;
    setDraftStatus('saving');

    // Use the same queue as automatic saves; a manual save cannot be followed
    // by an older scheduled write that overwrites the latest user input.
    writeQueueRef.current = writeQueueRef.current
      .catch(() => {})
      .then(async () => {
        if (completedRef.current || currentUserRef.current !== userId) return;
        await persistDraft(draft, userId);
      });
    try {
      await writeQueueRef.current;
      if (
        currentUserRef.current === userId &&
        !completedRef.current &&
        version === saveVersionRef.current
      ) {
        setDraftStatus('saved');
      }
    } catch {
      if (currentUserRef.current === userId && version === saveVersionRef.current) {
        setDraftStatus('unavailable');
      }
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      saving ||
      !visibleDraftReady ||
      !userId ||
      localConflictRef.current ||
      localConflict ||
      submitLockRef.current
    )
      return;
    const token = authSession?.access_token;
    if (!token) return;
    setError(null);

    // Chaque étape vérifie ses propres champs ; la dernière revérifie tout avant l'envoi.
    const missing = {
      ...(draft.displayName.trim() ? {} : { name: 'Indiquez un nom ou un pseudo.' }),
      ...(draft.currentSituation ? {} : { situation: 'Choisissez votre situation actuelle.' }),
    };
    if (step === 0 || step === LAST_STEP) {
      setFieldErrors(missing);
      if (missing.name || missing.situation) {
        goToStep(0, missing.name ? '[name="displayName"]' : '[name="currentSituation"]');
        return;
      }
    }

    if (step === 2 || step === LAST_STEP) {
      const problem =
        draft.realisticMin === '' || draft.normalRhythm === ''
          ? 'Indiquez les deux nombres de séances par semaine.'
          : Number(draft.realisticMin) > 21 || Number(draft.normalRhythm) > 21
            ? 'Indiquez au plus 21 séances par semaine.'
            : Number(draft.realisticMin) > Number(draft.normalRhythm)
              ? 'Le minimum réaliste ne peut pas dépasser le rythme normal.'
              : null;
      if (problem) {
        if (step !== 2) goToStep(2);
        setError({ code: 'validation', message: problem });
        return;
      }
    }

    if (step < LAST_STEP) {
      goToStep(step + 1);
      return;
    }

    if (activityStatus !== 'ready' && draft.activityTypeIds.length > 0) {
      setError({
        code: 'validation',
        message: 'Rechargez la liste des activités avant de terminer la configuration.',
      });
      return;
    }

    const parsed = parseOnboardingSubmission(
      draft,
      Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris',
    );
    if (!parsed.success) {
      setError({
        code: 'validation',
        message:
          'Vérifiez les champs, votre situation actuelle et le rythme hebdomadaire avant de continuer.',
      });
      return;
    }

    submitLockRef.current = true;
    setSaving(true);
    try {
      if (!(await sameOnboardingSession(userId, token))) return;
      // Stop a scheduled write and join any active save before checking
      // the revision that the user is about to submit to the server.
      if (saveTimerRef.current !== null) clearTimeout(saveTimerRef.current);
      saveVersionRef.current += 1;
      let localStoreUnavailable = draftStatus === 'unavailable';
      try {
        await writeQueueRef.current;
      } catch {
        if (localConflictRef.current) {
          setError({
            code: 'validation',
            message:
              'Un autre onglet a modifié ce brouillon. Aucune configuration n’a été envoyée.',
          });
          return;
        }
        // Browser restrictions can disable IndexedDB while the server is
        // still available. Do not falsely claim local draft protection.
        localStoreUnavailable = true;
        setDraftStatus('unavailable');
      }
      if (currentUserRef.current !== userId || completedRef.current || localConflictRef.current)
        return;
      if (!localStoreUnavailable) {
        // Persist the *current* form before the server RPC. The debounce
        // timer was cancelled on submit: without this write a quick submit
        // followed by a network error could silently lose the latest edits.
        try {
          // Include submit-triggered saves in the same queue as autosave.
          // The same-tab invalidation observer joins this queue before
          // comparing revisions, so it cannot mistake our own successful
          // write for a modification from another tab.
          writeQueueRef.current = writeQueueRef.current
            .catch(() => {})
            .then(() => persistDraft(draft, userId));
          await writeQueueRef.current;
        } catch {
          if (localConflictRef.current) {
            setError({
              code: 'validation',
              message:
                'Un autre onglet a modifié ce brouillon. Aucune configuration n’a été envoyée.',
            });
            return;
          }
          localStoreUnavailable = true;
          setDraftStatus('unavailable');
        }
      }
      if (!localStoreUnavailable) {
        let upToDate: boolean;
        try {
          upToDate = await isDraftRevisionCurrent(
            onboardingDraftId(userId),
            userId,
            draftTokenRef.current,
          );
        } catch {
          // A browser may deny IndexedDB; avoid claiming a saved draft.
          setDraftStatus('unavailable');
          upToDate = true;
        }
        if (!upToDate) {
          localConflictRef.current = true;
          setLocalConflict(true);
          setError({
            code: 'validation',
            message:
              'Le brouillon a changé dans un autre onglet. Aucune configuration n’a été envoyée. Rechargez la copie locale avant de continuer.',
          });
          return;
        }
      }
      // Local persistence may be unavailable in private browsing, but a
      // sign-out privacy purge/lock is never an acceptable fallback path.
      if (
        currentUserRef.current !== userId ||
        localConflictRef.current ||
        !isLocalPrivacyAvailable() ||
        !(await sameOnboardingSession(userId, token))
      )
        return;
      const result = await completeOnboarding(supabase, parsed.data);
      if (
        currentUserRef.current !== userId ||
        !isLocalPrivacyAvailable() ||
        localConflictRef.current ||
        !(await sameOnboardingSession(userId, token))
      )
        return;
      if (result.error) {
        setError(toPublicActionError(result.error, 'onboarding'));
        return;
      }

      // The server confirmed completion. Stop any queued writes, then remove
      // this account's local copy so an in-flight save cannot resurrect it.
      completedRef.current = true;
      if (saveTimerRef.current !== null) clearTimeout(saveTimerRef.current);
      await writeQueueRef.current.catch(() => {});
      try {
        const removed = await removeDraftGuarded(
          onboardingDraftId(userId),
          userId,
          draftTokenRef.current,
        );
        if (removed === 'conflict') {
          // Preserve a newer draft from another tab. The server completion
          // is authoritative; do not delete another tab's unsent edits.
          localConflictRef.current = true;
          setLocalConflict(true);
        }
      } catch {
        // A browser refusing local deletion must not undo a server-side success.
        // The next sign-out and local retention cleanup remain safeguards.
      }
      const returnTo = (location.state as { returnTo?: unknown } | null)?.returnTo;
      // The study was offered before the profile (CDC V2 section 9.2, same order as the mockup):
      // a participant reaches the initial questionnaire J0 through the study gate.
      navigate(safePostAuthDestination(returnTo), { replace: true });
    } catch (cause) {
      setError(toPublicActionError(cause, 'onboarding'));
    } finally {
      submitLockRef.current = false;
      setSaving(false);
    }
  }

  async function reloadLocalDraft() {
    if (
      !userId ||
      saving ||
      !localConflict ||
      !window.confirm(
        'Recharger le dernier brouillon de cet appareil ? Les champs non enregistrés dans cet onglet seront perdus.',
      )
    )
      return;
    const ownerId = userId;
    const checkVersion = ++conflictCheckVersionRef.current;
    if (saveTimerRef.current !== null) clearTimeout(saveTimerRef.current);
    saveVersionRef.current += 1;
    editedRef.current = false;
    await writeQueueRef.current.catch(() => {});
    if (currentUserRef.current !== ownerId || checkVersion !== conflictCheckVersionRef.current)
      return;
    try {
      const stored = await getDraft(onboardingDraftId(ownerId), ownerId);
      if (currentUserRef.current !== ownerId || checkVersion !== conflictCheckVersionRef.current)
        return;
      const inspected = inspectLocalDraft(stored, 'onboarding', readOnboardingDraft);
      if (inspected.status === 'unreadable') {
        setError({
          code: 'validation',
          message: 'Le brouillon enregistré est illisible. Aucune saisie n’a été remplacée.',
        });
        return;
      }
      // Another tab might save a newer revision while this reload is in
      // flight. Do not release the conflict lock for an already stale read.
      const revision = stored?.revisionToken ?? null;
      const stillCurrent = await isDraftRevisionCurrent(
        onboardingDraftId(ownerId),
        ownerId,
        revision,
      );
      if (currentUserRef.current !== ownerId || checkVersion !== conflictCheckVersionRef.current)
        return;
      if (!stillCurrent) {
        setError({
          code: 'validation',
          message:
            'Une version plus récente est apparue pendant le rechargement. Réessayez avant de continuer.',
        });
        return;
      }
      draftTokenRef.current = revision;
      setDraft(inspected.status === 'restored' ? inspected.draft : { ...emptyOnboardingDraft });
      setDraftStatus(inspected.status === 'restored' ? 'restored' : null);
      localConflictRef.current = false;
      setLocalConflict(false);
      setError(null);
    } catch {
      setDraftStatus('unavailable');
    }
  }

  const { title, lead } = STEPS[step]!;
  const studyOffered = (location.state as { studyOffered?: unknown } | null)?.studyOffered === true;

  return (
    <section className="ak-gate ak-setup" aria-labelledby="onboarding-title">
      <div className="q-progress">
        <div>
          <div>
            {studyOffered ? 'Étape 2 sur 2 · ' : ''}
            <h1 id="onboarding-title">Configurer Myrte</h1>
          </div>
          <span aria-label="Progression">
            {step + 1} / {STEPS.length}
          </span>
        </div>
        <div
          className="q-bar"
          aria-hidden="true"
          style={{ '--q-done': (step + 1) / STEPS.length } as CSSProperties}
        />
      </div>
      {!visibleDraftReady ? (
        <p role="status">Recherche d’un brouillon local…</p>
      ) : (
        <form className="ak-form" onSubmit={(event) => void onSubmit(event)} noValidate>
          <header className="ak-head" key={step}>
            <h2 className="h1" ref={stepTitleRef} tabIndex={-1}>
              {title}
            </h2>
            <p className="ak-gate-lead">{lead}</p>
          </header>
          {localConflict ? (
            <div className="ak-stack">
              <p role="alert">
                Ce brouillon local a changé dans un autre onglet ou ne peut plus être lu. Il reste
                protégé : la configuration ne sera ni écrasée ni renvoyée.
              </p>
              <p>
                Copiez les réponses non enregistrées si vous souhaitez les conserver avant de
                recharger.
              </p>
              <button
                type="button"
                className="btn soft"
                disabled={saving}
                onClick={() => void reloadLocalDraft()}
              >
                Recharger le brouillon de cet appareil
              </button>
            </div>
          ) : null}
          {step === 0 ? (
            <>
              <div className="ak-field">
                <label htmlFor="onboarding-name">Nom ou pseudo</label>
                <input
                  id="onboarding-name"
                  name="displayName"
                  required
                  maxLength={80}
                  autoComplete="nickname"
                  value={draft.displayName}
                  aria-invalid={fieldErrors.name ? true : undefined}
                  aria-describedby={fieldErrors.name ? 'onboarding-name-error' : undefined}
                  onChange={(event) => {
                    setFieldErrors((current) => ({ ...current, name: undefined }));
                    updateDraft({ displayName: event.target.value });
                  }}
                />
                {fieldErrors.name ? (
                  <span role="alert" id="onboarding-name-error" className="field-error">
                    {fieldErrors.name}
                  </span>
                ) : null}
              </div>
              <SituationField
                value={draft.currentSituation}
                error={fieldErrors.situation}
                onChange={(currentSituation) => {
                  setFieldErrors((current) => ({ ...current, situation: undefined }));
                  updateDraft({ currentSituation });
                }}
              />
            </>
          ) : null}
          {step === 1 ? (
            <>
              <div className="ak-field">
                <label htmlFor="onboarding-why">Pourquoi souhaitez-vous bouger davantage ?</label>
                <textarea
                  id="onboarding-why"
                  name="whyText"
                  rows={3}
                  maxLength={2000}
                  value={draft.whyText}
                  onChange={(event) => updateDraft({ whyText: event.target.value })}
                />
              </div>
              <div className="ak-field">
                <label htmlFor="onboarding-goal">Votre objectif personnel</label>
                <textarea
                  id="onboarding-goal"
                  name="goalText"
                  rows={3}
                  maxLength={2000}
                  value={draft.goalText}
                  onChange={(event) => updateDraft({ goalText: event.target.value })}
                />
              </div>
            </>
          ) : null}
          {step === 2 ? (
            <>
              <RhythmField
                name="realisticMin"
                what="minimum"
                label="Minimum réaliste de séances/semaine"
                hint="Ce que vous tenez même une semaine chargée."
                value={draft.realisticMin}
                onChange={(realisticMin) => updateDraft({ realisticMin })}
              />
              <RhythmField
                name="normalRhythm"
                what="normal"
                label="Rythme normal souhaité"
                hint="Ce que vous visez une semaine ordinaire."
                value={draft.normalRhythm}
                onChange={(normalRhythm) => updateDraft({ normalRhythm })}
              />
            </>
          ) : null}
          {step === LAST_STEP ? (
            <fieldset className="ak-chips">
              <legend>Activités pratiquées ou envisagées</legend>
              <p className="ak-fine">Facultatif. Vous pourrez modifier cette liste ensuite.</p>
              {activityStatus === 'loading' ? (
                <LoadingState label="Chargement des activités…" />
              ) : null}
              {activityError ? <p role="alert">{activityError}</p> : null}
              {activityStatus === 'error' ? (
                <button
                  type="button"
                  className="btn soft"
                  onClick={() => setActivityRefresh((value) => value + 1)}
                >
                  Réessayer le chargement des activités
                </button>
              ) : null}
              {activities.map((activity) => (
                <label key={activity.id}>
                  <input
                    type="checkbox"
                    checked={draft.activityTypeIds.includes(activity.id)}
                    onChange={(event) =>
                      updateDraft({
                        activityTypeIds: event.target.checked
                          ? [
                              ...draft.activityTypeIds.filter((id) => id !== activity.id),
                              activity.id,
                            ]
                          : draft.activityTypeIds.filter((id) => id !== activity.id),
                      })
                    }
                  />
                  <span>{activity.label}</span>
                </label>
              ))}
            </fieldset>
          ) : null}
          {error ? (
            <p role="alert" ref={errorRef} tabIndex={-1}>
              {error.message}
              {error.code === 'validation' ? '' : ` (Code : ${error.code})`}
            </p>
          ) : null}
          <div className="ak-setup-foot">
            <div className="ak-setup-actions">
              {step > 0 ? (
                <button
                  type="button"
                  className="btn soft big"
                  disabled={saving}
                  onClick={() => goToStep(step - 1)}
                >
                  Retour
                </button>
              ) : null}
              <button type="submit" className="btn now big" disabled={saving || localConflict}>
                {saving ? 'Enregistrement…' : step === LAST_STEP ? 'Terminer' : 'Continuer'}
              </button>
            </div>
            <div className="ak-draft">
              <p role="status">
                {draftStatus === 'restored'
                  ? 'Votre brouillon a été récupéré sur cet appareil.'
                  : draftStatus === 'saving'
                    ? 'Enregistrement du brouillon…'
                    : draftStatus === 'saved'
                      ? 'Brouillon enregistré sur cet appareil.'
                      : draftStatus === 'unavailable'
                        ? 'Sauvegarde locale indisponible sur cet appareil : ne quittez pas cette page avant d’avoir terminé.'
                        : ''}
              </p>
              <button
                type="button"
                className="link"
                disabled={saving || localConflict}
                onClick={() => void saveForLater()}
              >
                Enregistrer le brouillon maintenant
              </button>
            </div>
          </div>
          {step <= 1 ? (
            <p className="ak-gate-fine">
              Brouillon gardé sur cet appareil : effacé après validation, à la déconnexion, ou au
              bout de 7 jours.
            </p>
          ) : null}
        </form>
      )}
    </section>
  );
}
