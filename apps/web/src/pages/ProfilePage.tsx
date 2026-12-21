import { LoadingState } from '@myrte/ui';
import { RhythmField } from '../profile/RhythmField';
import { SITUATIONS } from '../profile/situations';
import { changeLabel } from '../profile/change-label';
import { profileProblem } from '../profile/profile-problem';
import { useEffect, useRef, useState } from 'react';
import {
  getMyPracticeProfile,
  getMyProfile,
  getPracticeProfileChanges,
  updateProfileSettings,
  type ProfileSettingsInput,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import { publicErrorMessage } from '../lib/user-errors';
import { visibleAccountState } from '../lib/account-state';
import { authSessionInstanceKey } from '../lib/auth-session-instance';
import {
  confirmedProfileSettings,
  requireOwnPracticeProfile,
  requireOwnProfile,
  requirePracticeChanges,
  type MyrteProfile,
  type MyrtePracticeProfile,
  type MyrtePracticeChange,
} from '../profile/read-contract';

type Profile = MyrteProfile;
type PracticeProfile = MyrtePracticeProfile;
type Change = MyrtePracticeChange;

type ProfileView = {
  userId: string | null;
  profile: Profile | null;
  practice: PracticeProfile | null;
  changes: Change[];
  reviewEnabled: boolean;
  /** Increment only after a verified server reread, resetting uncontrolled inputs. */
  formRevision: number;
  loading: boolean;
  busy: boolean;
  error: string | null;
  status: string | null;
};

function initialView(userId: string | null): ProfileView {
  return {
    userId,
    profile: null,
    practice: null,
    changes: [],
    reviewEnabled: false,
    formRevision: 0,
    loading: true,
    busy: false,
    error: null,
    status: null,
  };
}

const TABS = [
  { id: 'me', label: 'Moi' },
  { id: 'why', label: 'Mon pourquoi' },
  { id: 'pace', label: 'Mon rythme' },
] as const;
type TabId = (typeof TABS)[number]['id'];

export function ProfilePage() {
  const { user, session } = useAuth();
  return (
    <ScopedProfilePage key={`${user?.id ?? 'signed-out'}:${authSessionInstanceKey(session)}`} />
  );
}

function ScopedProfilePage() {
  const { user, session: authSession } = useAuth();
  const userId = user?.id ?? null;
  const [stored, setStored] = useState<ProfileView>(() => initialView(null));
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState<TabId>('me');
  const [pace, setPace] = useState({ min: '', normal: '' });
  const lifecycleRef = useRef(0);
  const activeUserRef = useRef(userId);
  activeUserRef.current = userId;
  const actionLockRef = useRef(false);
  const authRef = useRef(authSession);
  authRef.current = authSession;
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});
  const state = visibleAccountState(stored, userId, initialView(userId));
  const { profile, practice, changes, reviewEnabled, formRevision, loading, busy, error, status } =
    state;

  function commit(
    owner: string,
    lifecycle: number,
    change: (previous: ProfileView) => ProfileView,
  ) {
    if (lifecycleRef.current !== lifecycle || activeUserRef.current !== owner) return;
    setStored((previous) =>
      lifecycleRef.current === lifecycle &&
      activeUserRef.current === owner &&
      previous.userId === owner
        ? change(previous)
        : previous,
    );
  }

  async function refresh(
    owner: string,
    lifecycle: number,
  ): Promise<{ profile: Profile; practice: PracticeProfile } | null> {
    const token = authSession?.access_token;
    commit(owner, lifecycle, (previous) => ({ ...previous, loading: true, error: null }));
    if (!token || !(await stillCurrent(owner, lifecycle, token))) return null;
    try {
      const [profileResult, practiceResult, changesResult] = await Promise.all([
        getMyProfile(supabase),
        getMyPracticeProfile(supabase),
        getPracticeProfileChanges(supabase),
      ]);
      if (!(await stillCurrent(owner, lifecycle, token))) return null;
      if (profileResult.error || practiceResult.error || changesResult.error) {
        throw profileResult.error ?? practiceResult.error ?? changesResult.error;
      }
      const nextProfile = requireOwnProfile(profileResult.data, owner);
      const nextPractice = requireOwnPracticeProfile(practiceResult.data, owner);
      const nextChanges = requirePracticeChanges(changesResult.data);
      if (lifecycleRef.current === lifecycle && activeUserRef.current === owner)
        setPace({
          min: String(nextPractice.realistic_min_sessions_per_week),
          normal: String(nextPractice.normal_sessions_per_week),
        });
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        profile: nextProfile,
        practice: nextPractice,
        changes: nextChanges,
        formRevision: previous.formRevision + 1,
        reviewEnabled: Boolean(nextProfile.review_day_of_week && nextProfile.review_time_local),
        error: null,
        loading: false,
      }));
      return { profile: nextProfile, practice: nextPractice };
    } catch (cause) {
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        profile: null,
        practice: null,
        changes: [],
        loading: false,
        error: publicErrorMessage(cause, 'profile'),
      }));
      return null;
    }
  }

  useEffect(() => {
    const lifecycle = ++lifecycleRef.current;
    actionLockRef.current = false;
    setStored(initialView(userId));
    if (userId) void refresh(userId, lifecycle);
    return () => {
      if (lifecycleRef.current === lifecycle) ++lifecycleRef.current;
    };
  }, [userId, reload]);

  async function stillCurrent(owner: string, lifecycle: number, token: string): Promise<boolean> {
    if (
      !owner ||
      !token ||
      activeUserRef.current !== owner ||
      lifecycleRef.current !== lifecycle ||
      authRef.current?.access_token !== token
    )
      return false;
    try {
      const { data, error: sessionError } = await supabase.auth.getSession();
      return (
        activeUserRef.current === owner &&
        lifecycleRef.current === lifecycle &&
        authRef.current?.access_token === token &&
        !sessionError &&
        data.session?.user.id === owner &&
        data.session.access_token === token
      );
    } catch {
      return false;
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || !profile || !practice || loading || busy || actionLockRef.current) return;
    const form = new FormData(event.currentTarget);
    // Les trois volets partagent un seul envoi : on ouvre celui qui contient l'erreur.
    const problem = profileProblem({
      displayName: String(form.get('displayName') ?? ''),
      socialHandle: String(form.get('socialHandle') ?? ''),
      min: pace.min,
      normal: pace.normal,
      reviewTime: reviewEnabled ? String(form.get('reviewTime') ?? '') : null,
    });
    if (problem) {
      setTab(problem.tab);
      commit(userId, lifecycleRef.current, (previous) => ({
        ...previous,
        status: null,
        error: problem.message,
      }));
      return;
    }
    const min = Number(pace.min);
    const normal = Number(pace.normal);
    const owner = userId;
    const lifecycle = lifecycleRef.current;
    const token = authSession?.access_token;
    if (!token) return;
    const payload: ProfileSettingsInput = {
      displayName: String(form.get('displayName') ?? ''),
      socialHandle: String(form.get('socialHandle') ?? '') || undefined,
      currentSituation: String(
        form.get('currentSituation'),
      ) as PracticeProfile['current_situation'],
      whyText: String(form.get('whyText') ?? '') || undefined,
      goalText: String(form.get('goalText') ?? '') || undefined,
      realisticMinSessionsPerWeek: min,
      normalSessionsPerWeek: normal,
      reviewDayOfWeek: reviewEnabled ? Number(form.get('reviewDay')) : undefined,
      reviewTimeLocal: reviewEnabled ? String(form.get('reviewTime') ?? '') : undefined,
      timezone:
        Intl.DateTimeFormat().resolvedOptions().timeZone || profile.timezone || 'Europe/Paris',
    };
    actionLockRef.current = true;
    commit(owner, lifecycle, (previous) => ({
      ...previous,
      busy: true,
      status: null,
      error: null,
    }));
    try {
      if (!(await stillCurrent(owner, lifecycle, token))) return;
      const result = await updateProfileSettings(supabase, payload);
      if (!(await stillCurrent(owner, lifecycle, token))) return;
      // A transport failure does not prove the server ignored the update.
      const verified = await refresh(owner, lifecycle);
      if (!verified) return;
      if (result.error) {
        commit(owner, lifecycle, (previous) => ({
          ...previous,
          error:
            publicErrorMessage(result.error, 'profile') +
            ' Vérifiez les valeurs chargées avant de réessayer.',
        }));
      } else if (confirmedProfileSettings(payload, verified.profile, verified.practice)) {
        commit(owner, lifecycle, (previous) => ({
          ...previous,
          status: 'Profil et repères enregistrés.',
        }));
      } else {
        commit(owner, lifecycle, (previous) => ({
          ...previous,
          error:
            'Les valeurs rechargées ne correspondent pas encore à votre modification. Vérifiez les repères avant un nouvel essai.',
        }));
      }
    } catch (cause) {
      await refresh(owner, lifecycle);
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        error:
          publicErrorMessage(cause, 'profile') +
          ' Vérifiez les valeurs chargées avant de réessayer.',
      }));
    } finally {
      if (lifecycleRef.current === lifecycle) actionLockRef.current = false;
      commit(owner, lifecycle, (previous) => ({ ...previous, busy: false }));
    }
  }

  if (loading) return <LoadingState label="Chargement du profil…" />;
  if (error && (!profile || !practice))
    return (
      <section className="ak-page">
        <h1 className="h1">Profil et repères</h1>
        <p role="alert">{error}</p>
        <button
          type="button"
          className="btn soft"
          onClick={() => setReload((previous) => previous + 1)}
        >
          Réessayer le chargement du profil
        </button>
      </section>
    );
  if (!profile || !practice) return <p role="status">Profil indisponible pour le moment.</p>;

  function onTabKey(event: React.KeyboardEvent, index: number) {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = TABS[(index + step + TABS.length) % TABS.length]!.id;
    setTab(next);
    tabRefs.current[next]?.focus();
  }
  const panel = (id: TabId) => ({
    id: `profile-panel-${id}`,
    role: 'tabpanel',
    'aria-labelledby': `profile-tab-${id}`,
    className: 'ak-panel',
    hidden: tab !== id,
  });

  return (
    <section className="ak-page" aria-labelledby="profile-title">
      <h1 id="profile-title" className="h1">
        Profil et repères
      </h1>
      <div className="ak-tabs" role="tablist" aria-label="Volets du profil">
        {TABS.map((item, index) => (
          <button
            key={item.id}
            ref={(node) => {
              tabRefs.current[item.id] = node;
            }}
            type="button"
            role="tab"
            id={`profile-tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`profile-panel-${item.id}`}
            tabIndex={tab === item.id ? 0 : -1}
            onClick={() => setTab(item.id)}
            onKeyDown={(event) => onTabKey(event, index)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {status ? <p role="status">{status}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      <form key={formRevision} className="ak-form" onSubmit={onSubmit} aria-busy={busy} noValidate>
        <div {...panel('me')}>
          <div className="ak-field">
            <label htmlFor="profile-name">Nom ou pseudo</label>
            <input
              id="profile-name"
              name="displayName"
              defaultValue={profile.display_name}
              required
              maxLength={80}
            />
          </div>
          <div className="ak-field">
            <label htmlFor="profile-handle">Identifiant social</label>
            <input
              id="profile-handle"
              name="socialHandle"
              defaultValue={profile.social_handle ?? ''}
              maxLength={30}
              autoCapitalize="none"
              aria-describedby="profile-handle-hint"
            />
            <p className="ak-fine" id="profile-handle-hint">
              Pour que vos proches vous retrouvent dans le Cercle.
            </p>
          </div>
          <div className="ak-field">
            <label htmlFor="profile-situation">Situation actuelle</label>
            <select
              id="profile-situation"
              name="currentSituation"
              defaultValue={practice.current_situation}
            >
              {SITUATIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div {...panel('why')}>
          <div className="ak-field">
            <label htmlFor="profile-why">Pourquoi personnel</label>
            <textarea
              id="profile-why"
              name="whyText"
              rows={4}
              maxLength={2000}
              defaultValue={practice.why_text ?? ''}
            />
          </div>
          <div className="ak-field">
            <label htmlFor="profile-goal">Objectif actuel</label>
            <textarea
              id="profile-goal"
              name="goalText"
              rows={4}
              maxLength={2000}
              defaultValue={practice.goal_text ?? ''}
            />
          </div>
        </div>
        <div {...panel('pace')}>
          <RhythmField
            name="realisticMin"
            what="minimum"
            label="Minimum réaliste"
            hint="Séances tenues même une semaine chargée."
            value={pace.min}
            onChange={(min) => setPace((previous) => ({ ...previous, min }))}
          />
          <RhythmField
            name="normalRhythm"
            what="normal"
            label="Rythme normal"
            hint="Séances visées une semaine ordinaire."
            value={pace.normal}
            onChange={(normal) => setPace((previous) => ({ ...previous, normal }))}
          />
          <label className="ak-switch">
            <span>Définir un moment habituel pour mon bilan</span>
            <input
              type="checkbox"
              checked={reviewEnabled}
              onChange={(event) => {
                if (userId)
                  commit(userId, lifecycleRef.current, (previous) => ({
                    ...previous,
                    reviewEnabled: event.target.checked,
                  }));
              }}
            />
          </label>
          {reviewEnabled ? (
            <div className="ak-pair">
              <div className="ak-field">
                <label htmlFor="profile-review-day">Jour</label>
                <select
                  id="profile-review-day"
                  name="reviewDay"
                  defaultValue={profile.review_day_of_week ?? 7}
                >
                  <option value={1}>Lundi</option>
                  <option value={2}>Mardi</option>
                  <option value={3}>Mercredi</option>
                  <option value={4}>Jeudi</option>
                  <option value={5}>Vendredi</option>
                  <option value={6}>Samedi</option>
                  <option value={7}>Dimanche</option>
                </select>
              </div>
              <div className="ak-field">
                <label htmlFor="profile-review-time">Heure</label>
                <input
                  id="profile-review-time"
                  name="reviewTime"
                  type="time"
                  defaultValue={profile.review_time_local?.slice(0, 5) ?? '18:00'}
                  required
                />
              </div>
            </div>
          ) : null}
        </div>
        <button type="submit" className="btn now big" disabled={busy}>
          {busy ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </form>
      {changes.length > 0 ? (
        <details className="more-details">
          <summary>Changements récents ({changes.length})</summary>
          <ul className="ak-changes">
            {changes.map((change) => (
              <li key={change.id}>
                <span>{changeLabel(change.field_name)}</span>
                <time dateTime={change.changed_at}>
                  {new Date(change.changed_at).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </time>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
