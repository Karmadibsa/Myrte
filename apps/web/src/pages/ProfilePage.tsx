import { LoadingState } from '@myrte/ui';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  getMyPracticeProfile,
  getMyProfile,
  getPracticeProfileChanges,
  signOut,
  updateProfileSettings,
  type ProfileSettingsInput,
} from '@myrte/database';
import { BODY_METRICS_ENABLED } from '../body-metrics/enabled';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import { getLocalDataRisk } from '../offline/local-data-risk';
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
import { detachBrowserPushForSignOut } from '../notifications/push';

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

export function ProfilePage() {
  const { user, session } = useAuth();
  return (
    <ScopedProfilePage key={`${user?.id ?? 'signed-out'}:${authSessionInstanceKey(session)}`} />
  );
}

function ScopedProfilePage() {
  const navigate = useNavigate();
  const { user, session: authSession } = useAuth();
  const userId = user?.id ?? null;
  const [stored, setStored] = useState<ProfileView>(() => initialView(null));
  const [reload, setReload] = useState(0);
  const lifecycleRef = useRef(0);
  const activeUserRef = useRef(userId);
  activeUserRef.current = userId;
  const actionLockRef = useRef(false);
  const authRef = useRef(authSession);
  authRef.current = authSession;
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
    const min = Number(form.get('realisticMin'));
    const normal = Number(form.get('normalRhythm'));
    if (min > normal) {
      commit(userId, lifecycleRef.current, (previous) => ({
        ...previous,
        error: 'Le minimum réaliste ne peut pas dépasser le rythme normal.',
      }));
      return;
    }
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

  async function onSignOut() {
    if (!userId || busy || actionLockRef.current) return;
    const owner = userId;
    const lifecycle = lifecycleRef.current;
    const token = authSession?.access_token;
    if (!token) return;
    actionLockRef.current = true;
    commit(owner, lifecycle, (previous) => ({
      ...previous,
      busy: true,
      error: null,
      status: null,
    }));

    try {
      // Fail closed when the local loss estimate cannot be read.
      const risk = await getLocalDataRisk(owner);
      if (!(await stillCurrent(owner, lifecycle, token))) return;
      if (risk.draftCount > 0 || risk.unsyncedCount > 0) {
        const warning = `Ce navigateur contient ${risk.draftCount} brouillon(s) et ${risk.unsyncedCount} saisie(s) non synchronisée(s). La déconnexion les effacera de cet appareil, même si elles n'ont jamais atteint le serveur. Voulez-vous vraiment vous déconnecter ? Vous pouvez d'abord télécharger vos saisies locales depuis « Mes données ».`;
        if (!window.confirm(warning)) {
          commit(owner, lifecycle, (previous) => ({
            ...previous,
            status: 'Déconnexion annulée. Vos saisies locales ont été conservées.',
          }));
          return;
        }
      }
      if (!(await stillCurrent(owner, lifecycle, token))) return;
      const pushCleanup = await detachBrowserPushForSignOut();
      if (!(await stillCurrent(owner, lifecycle, token))) return;
      const result = await signOut(supabase);
      if (lifecycleRef.current !== lifecycle || activeUserRef.current !== owner) return;
      if (result.error) {
        commit(owner, lifecycle, (previous) => ({
          ...previous,
          error: publicErrorMessage(result.error, 'profile'),
          status:
            !pushCleanup.remoteRevoked || !pushCleanup.browserUnsubscribed
              ? 'La déconnexion a échoué, mais Myrte a tenté de détacher les notifications de cet appareil.'
              : null,
        }));
        return;
      }
      navigate('/connexion', { replace: true });
    } catch (cause) {
      commit(owner, lifecycle, (previous) => ({
        ...previous,
        error: publicErrorMessage(cause, 'profile'),
      }));
    } finally {
      if (lifecycleRef.current === lifecycle) actionLockRef.current = false;
      commit(owner, lifecycle, (previous) => ({ ...previous, busy: false }));
    }
  }

  if (loading) return <LoadingState label="Chargement du profil…" />;
  if (error && (!profile || !practice))
    return (
      <section>
        <h1>Profil et repères</h1>
        <p role="alert">{error}</p>
        <button type="button" onClick={() => setReload((previous) => previous + 1)}>
          Réessayer le chargement du profil
        </button>
      </section>
    );
  if (!profile || !practice) return <p role="status">Profil indisponible pour le moment.</p>;

  return (
    <section aria-labelledby="profile-title">
      <h1 id="profile-title">Profil et repères</h1>
      <p>
        Ces valeurs restent vos propres repères. Les modifier n’est pas présenté comme une
        progression ou une régression.
      </p>
      {status ? <p role="status">{status}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      <form key={formRevision} onSubmit={onSubmit} aria-busy={busy}>
        <h2>Profil</h2>
        <p>
          <label>
            Nom ou pseudo{' '}
            <input name="displayName" defaultValue={profile.display_name} required maxLength={80} />
          </label>
        </p>
        <p>
          <label>
            Identifiant social{' '}
            <input
              name="socialHandle"
              defaultValue={profile.social_handle ?? ''}
              minLength={3}
              maxLength={30}
              pattern="[A-Za-z0-9_-]+"
            />
          </label>
        </p>
        <p>
          <label>
            Situation actuelle{' '}
            <select name="currentSituation" defaultValue={practice.current_situation}>
              <option value="starting">Je commence</option>
              <option value="restarting">Je reprends</option>
              <option value="irregular">Ma pratique est irrégulière</option>
              <option value="stable">Ma pratique est plutôt stable</option>
              <option value="other">Autre</option>
            </select>
          </label>
        </p>
        <h2>Pourquoi et objectif</h2>
        <p>
          <label>
            Pourquoi personnel{' '}
            <textarea
              name="whyText"
              rows={3}
              maxLength={2000}
              defaultValue={practice.why_text ?? ''}
            />
          </label>
        </p>
        <p>
          <label>
            Objectif actuel{' '}
            <textarea
              name="goalText"
              rows={3}
              maxLength={2000}
              defaultValue={practice.goal_text ?? ''}
            />
          </label>
        </p>
        <h2>Rythme</h2>
        <p>
          <label>
            Minimum réaliste{' '}
            <input
              name="realisticMin"
              type="number"
              min={0}
              max={21}
              defaultValue={practice.realistic_min_sessions_per_week}
              required
            />
          </label>
        </p>
        <p>
          <label>
            Rythme normal{' '}
            <input
              name="normalRhythm"
              type="number"
              min={0}
              max={21}
              defaultValue={practice.normal_sessions_per_week}
              required
            />
          </label>
        </p>
        <h2>Bilan hebdomadaire</h2>
        <p>
          <label>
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
            />{' '}
            Définir un moment habituel pour mon bilan
          </label>
        </p>
        {reviewEnabled ? (
          <>
            <p>
              <label>
                Jour{' '}
                <select name="reviewDay" defaultValue={profile.review_day_of_week ?? 7}>
                  <option value={1}>Lundi</option>
                  <option value={2}>Mardi</option>
                  <option value={3}>Mercredi</option>
                  <option value={4}>Jeudi</option>
                  <option value={5}>Vendredi</option>
                  <option value={6}>Samedi</option>
                  <option value={7}>Dimanche</option>
                </select>
              </label>
            </p>
            <p>
              <label>
                Heure{' '}
                <input
                  name="reviewTime"
                  type="time"
                  defaultValue={profile.review_time_local?.slice(0, 5) ?? '18:00'}
                  required
                />
              </label>
            </p>
          </>
        ) : null}
        <button type="submit" disabled={busy}>
          {busy ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </form>
      <h2>Historique léger des changements</h2>
      {changes.length === 0 ? (
        <p>Aucun changement important enregistré.</p>
      ) : (
        <ul>
          {changes.map((change) => (
            <li key={change.id}>
              {new Date(change.changed_at).toLocaleString('fr-FR')} — {change.field_name} modifié
            </li>
          ))}
        </ul>
      )}
      {BODY_METRICS_ENABLED ? (
        <section aria-labelledby="weight-link-title">
          <h2 id="weight-link-title">Poids (facultatif, privé)</h2>
          <p>
            <Link to="/profil/poids">Gérer le suivi de mon poids</Link>
          </p>
        </section>
      ) : null}
      <section aria-labelledby="session-title">
        <h2 id="session-title">Session</h2>
        <p>
          La déconnexion efface les brouillons et saisies hors ligne conservés sur cet appareil.
          Elle retire aussi, au mieux des capacités du navigateur, l’abonnement Push de cet
          appareil.
        </p>
        <p>
          <Link to="/parametres/donnees">
            Télécharger mes saisies locales avant de me déconnecter
          </Link>
        </p>
        <button type="button" disabled={busy} onClick={() => void onSignOut()}>
          Se déconnecter
        </button>
      </section>
    </section>
  );
}
