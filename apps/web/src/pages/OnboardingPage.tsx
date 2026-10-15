import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { completeOnboarding, getSystemAndOwnActivityTypes } from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import { safePostAuthDestination } from '../auth/redirect';
import { clearExpiredLocalData, getDraft, removeDraft, saveDraft } from '../offline/drafts';
import { supabase } from '../lib/supabase';
import { toPublicActionError, type PublicActionError } from '../lib/user-errors';
import {
  emptyOnboardingDraft,
  onboardingDraftId,
  parseOnboardingSubmission,
  readOnboardingDraft,
  type OnboardingDraft,
} from '../onboarding/draft';

type Activity = { id: string; label: string };
type DraftStatus = 'restored' | 'saving' | 'saved' | 'unavailable' | null;
type ActivityStatus = 'loading' | 'ready' | 'error';

export function OnboardingPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [draft, setDraft] = useState<OnboardingDraft>({ ...emptyOnboardingDraft });
  const [draftReady, setDraftReady] = useState(false);
  const [draftStatus, setDraftStatus] = useState<DraftStatus>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [activityStatus, setActivityStatus] = useState<ActivityStatus>('loading');
  const [activityRefresh, setActivityRefresh] = useState(0);
  const [activityError, setActivityError] = useState<string | null>(null);
  const [error, setError] = useState<PublicActionError | null>(null);
  const [saving, setSaving] = useState(false);

  const editedRef = useRef(false);
  const completedRef = useRef(false);
  const currentUserRef = useRef(userId);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveVersionRef = useRef(0);

  useEffect(() => {
    let active = true;
    currentUserRef.current = userId;
    editedRef.current = false;
    completedRef.current = false;
    setDraftReady(false);
    setDraftStatus(null);

    if (!userId) return () => { active = false; };

    void (async () => {
      try {
        await clearExpiredLocalData();
        const stored = await getDraft(onboardingDraftId(userId), userId);
        if (!active) return;
        const restored = readOnboardingDraft(stored?.payload);
        setDraft(restored ?? { ...emptyOnboardingDraft });
        if (restored) setDraftStatus('restored');
      } catch {
        // Private browsing can disable IndexedDB. Onboarding itself must still work.
        if (active) setDraftStatus('unavailable');
      } finally {
        if (active) setDraftReady(true);
      }
    })();

    return () => {
      active = false;
      // Prevent a queued local write from reviving the previous account's
      // draft when Auth changes or the form unmounts.
      if (currentUserRef.current === userId) currentUserRef.current = null;
      if (saveTimerRef.current !== null) clearTimeout(saveTimerRef.current);
    };
  }, [userId]);

  useEffect(() => {
    if (!draftReady || !editedRef.current || !userId || completedRef.current) return;

    const version = ++saveVersionRef.current;
    let active = true;
    setDraftStatus('saving');
    const timer = setTimeout(() => {
      writeQueueRef.current = writeQueueRef.current.catch(() => {}).then(async () => {
        if (completedRef.current || currentUserRef.current !== userId) return;
        await saveDraft({
          id: onboardingDraftId(userId),
          userId,
          kind: 'onboarding',
          payload: draft,
        });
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
  }, [draft, draftReady, userId]);

  useEffect(() => {
    let active = true;
    setActivityStatus('loading');
    setActivityError(null);
    void getSystemAndOwnActivityTypes(supabase)
      .then(({ data, error: cause }) => {
        if (!active) return;
        if (cause) {
          setActivityStatus('error');
          setActivityError(toPublicActionError(cause, 'activity_catalog').message);
          return;
        }
        setActivities((data ?? []) as Activity[]);
        setActivityStatus('ready');
      })
      .catch((cause) => {
        if (!active) return;
        setActivityStatus('error');
        setActivityError(toPublicActionError(cause, 'activity_catalog').message);
      });
    return () => { active = false; };
  }, [activityRefresh]);

  function updateDraft(patch: Partial<OnboardingDraft>) {
    editedRef.current = true;
    setDraft((current) => ({ ...current, ...patch }));
  }

  async function saveForLater() {
    if (!draftReady || !userId || completedRef.current || saving) return;
    if (saveTimerRef.current !== null) clearTimeout(saveTimerRef.current);
    const version = ++saveVersionRef.current;
    setDraftStatus('saving');

    // Use the same queue as automatic saves; a manual save cannot be followed
    // by an older scheduled write that overwrites the latest user input.
    writeQueueRef.current = writeQueueRef.current.catch(() => {}).then(async () => {
      if (completedRef.current || currentUserRef.current !== userId) return;
      await saveDraft({
        id: onboardingDraftId(userId),
        userId,
        kind: 'onboarding',
        payload: draft,
      });
    });
    try {
      await writeQueueRef.current;
      if (currentUserRef.current === userId && !completedRef.current
        && version === saveVersionRef.current) {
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
    if (saving || !draftReady || !userId) return;
    setError(null);

    if (Number(draft.realisticMin) > Number(draft.normalRhythm)) {
      setError({ code: 'validation', message: 'Le minimum réaliste ne peut pas dépasser le rythme normal.' });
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
        message: 'Vérifiez les champs, le rythme hebdomadaire et l’identifiant social avant de continuer.',
      });
      return;
    }

    setSaving(true);
    try {
      const result = await completeOnboarding(supabase, parsed.data);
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
        await removeDraft(onboardingDraftId(userId), userId);
      } catch {
        // A browser refusing local deletion must not undo a server-side success.
        // The next sign-out and local retention cleanup remain safeguards.
      }
      const returnTo = (location.state as { returnTo?: unknown } | null)?.returnTo;
      navigate(safePostAuthDestination(returnTo), { replace: true });
    } catch (cause) {
      setError(toPublicActionError(cause, 'onboarding'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="onboarding-title">
      <h1 id="onboarding-title">Configurer Myrte</h1>
      <p>Écran fonctionnel provisoire. La présentation finale sera définie après l’audit Figma.</p>
      <p>Vos réponses sont conservées uniquement sur cet appareil pour reprendre plus tard. Elles sont effacées après validation ou à la déconnexion et les anciens brouillons sont nettoyés après 7 jours.</p>
      {!draftReady ? <p role="status">Recherche d’un brouillon local…</p> : (
        <form onSubmit={(event) => void onSubmit(event)}>
          <p><label>Nom ou pseudo <input name="displayName" required maxLength={80}
            value={draft.displayName} onChange={(event) => updateDraft({ displayName: event.target.value })} /></label></p>
          <p><label>Identifiant social <input name="socialHandle" minLength={3} maxLength={30} pattern="[A-Za-z0-9_-]+"
            value={draft.socialHandle} onChange={(event) => updateDraft({ socialHandle: event.target.value })} /></label></p>
          <p><label>Situation actuelle <select name="currentSituation" value={draft.currentSituation}
            onChange={(event) => updateDraft({ currentSituation: event.target.value as OnboardingDraft['currentSituation'] })}>
            <option value="starting">Je commence</option>
            <option value="restarting">Je reprends</option>
            <option value="irregular">Ma pratique est irrégulière</option>
            <option value="stable">Ma pratique est plutôt stable</option>
            <option value="other">Autre</option>
          </select></label></p>
          <p><label>Pourquoi souhaitez-vous bouger davantage ? <textarea name="whyText" rows={3} maxLength={2000}
            value={draft.whyText} onChange={(event) => updateDraft({ whyText: event.target.value })} /></label></p>
          <p><label>Votre objectif personnel <textarea name="goalText" rows={3} maxLength={2000}
            value={draft.goalText} onChange={(event) => updateDraft({ goalText: event.target.value })} /></label></p>
          <p><label>Minimum réaliste de séances/semaine <input name="realisticMin" type="number" min={0} max={21} required
            value={draft.realisticMin} onChange={(event) => updateDraft({ realisticMin: event.target.value })} /></label></p>
          <p><label>Rythme normal souhaité <input name="normalRhythm" type="number" min={0} max={21} required
            value={draft.normalRhythm} onChange={(event) => updateDraft({ normalRhythm: event.target.value })} /></label></p>
          <fieldset>
            <legend>Activités pratiquées ou envisagées</legend>
            <p>Cette sélection est facultative. Vous pourrez la modifier ensuite.</p>
            {activityStatus === 'loading' ? <p role="status">Chargement des activités…</p> : null}
            {activityError ? <p role="alert">{activityError}</p> : null}
            {activityStatus === 'error' ? <button type="button" onClick={() => setActivityRefresh((value) => value + 1)}>
              Réessayer le chargement des activités
            </button> : null}
            {activities.map((activity) => (
              <label key={activity.id} style={{ display: 'block' }}>
                <input type="checkbox" checked={draft.activityTypeIds.includes(activity.id)}
                  onChange={(event) => updateDraft({
                    activityTypeIds: event.target.checked
                      ? [...draft.activityTypeIds.filter((id) => id !== activity.id), activity.id]
                      : draft.activityTypeIds.filter((id) => id !== activity.id),
                  })}
                /> {activity.label}
              </label>
            ))}
          </fieldset>
          {draftStatus === 'restored' ? <p role="status">Votre brouillon a été récupéré sur cet appareil.</p> : null}
          {draftStatus === 'saving' ? <p role="status">Enregistrement du brouillon…</p> : null}
          {draftStatus === 'saved' ? <p role="status">Brouillon enregistré sur cet appareil.</p> : null}
          {draftStatus === 'unavailable' ? <p role="status">Sauvegarde locale indisponible sur cet appareil : ne quittez pas cette page avant d’avoir terminé.</p> : null}
          {error ? <p role="alert">{error.message} (Code : {error.code})</p> : null}
          <button type="submit" disabled={saving}>{saving ? 'Enregistrement…' : 'Continuer'}</button>
          {' '}
          <button type="button" disabled={saving} onClick={() => void saveForLater()}>
            Enregistrer le brouillon maintenant
          </button>
        </form>
      )}
    </section>
  );
}
