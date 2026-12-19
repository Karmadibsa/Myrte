import { LoadingState } from '@myrte/ui';
import { useEffect, useRef, useState } from 'react';
import {
  createCustomActivity,
  getMyActivityPreferences,
  getSystemAndOwnActivityTypes,
  hideCustomActivity,
  removeActivityPreference,
  setActivityPreference,
} from '@myrte/database';
import { useAuth } from '../auth/AuthProvider';
import { visibleAccountState } from '../lib/account-state';
import { authSessionInstanceKey } from '../lib/auth-session-instance';
import {
  confirmedNewCustomActivity,
  requireActivityPreferenceRows,
  requireActivitySettingsRows,
  type OwnedActivity,
  type OwnedActivityPreference,
} from '../activities/settings-read';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { CustomTagsSection } from '../activities/CustomTagsSection';

type Activity = OwnedActivity;
type Preference = OwnedActivityPreference;
type ActivitiesView = {
  userId: string | null;
  activities: Activity[] | null;
  preferences: Preference[] | null;
  loading: boolean;
  busy: boolean;
  error: string | null;
  /** Échec d'une action : la liste relue reste affichée pour la vérifier. */
  actionError: string | null;
  status: string | null;
};

function initialView(userId: string | null): ActivitiesView {
  return {
    userId,
    activities: null,
    preferences: null,
    loading: true,
    busy: false,
    error: null,
    actionError: null,
    status: null,
  };
}

export function ActivitiesSettingsPage() {
  const { user, session } = useAuth();
  return (
    <ScopedActivitiesSettingsPage
      key={`${user?.id ?? 'signed-out'}:${authSessionInstanceKey(session)}`}
    />
  );
}

function ScopedActivitiesSettingsPage() {
  const { user, session: authSession } = useAuth();
  const userId = user?.id ?? null;
  const [stored, setStored] = useState<ActivitiesView>(() => initialView(null));
  const [reload, setReload] = useState(0);
  const lifecycleRef = useRef(0);
  const actionLockRef = useRef(false);
  const authRef = useRef(authSession);
  authRef.current = authSession;

  async function sameActivitiesSession(owner: string, token: string): Promise<boolean> {
    if (!owner || !token || userId !== owner || authRef.current?.access_token !== token)
      return false;
    try {
      const { data, error } = await supabase.auth.getSession();
      return (
        !error &&
        userId === owner &&
        authRef.current?.access_token === token &&
        data.session?.user.id === owner &&
        data.session.access_token === token
      );
    } catch {
      return false;
    }
  }
  const { activities, preferences, loading, busy, error, actionError, status } =
    visibleAccountState(stored, userId, initialView(userId));

  function commit(
    owner: string,
    lifecycle: number,
    change: (value: ActivitiesView) => ActivitiesView,
  ) {
    if (lifecycleRef.current !== lifecycle) return;
    setStored((current) =>
      lifecycleRef.current === lifecycle && current.userId === owner ? change(current) : current,
    );
  }

  async function refresh(owner: string, lifecycle: number): Promise<boolean> {
    const token = authSession?.access_token;
    commit(owner, lifecycle, (state) => ({
      ...state,
      loading: true,
      error: null,
    }));
    if (!token || !(await sameActivitiesSession(owner, token))) return false;
    try {
      const [activityResult, preferenceResult] = await Promise.all([
        getSystemAndOwnActivityTypes(supabase),
        getMyActivityPreferences(supabase),
      ]);
      if (!(await sameActivitiesSession(owner, token)) || lifecycleRef.current !== lifecycle)
        return false;
      if (activityResult.error || preferenceResult.error) {
        throw activityResult.error ?? preferenceResult.error;
      }
      // An absent RPC/SQL response is not evidence of a truly empty list.
      const verifiedActivities = requireActivitySettingsRows(activityResult.data, owner);
      const verifiedPreferences = requireActivityPreferenceRows(preferenceResult.data);
      commit(owner, lifecycle, (state) => ({
        ...state,
        loading: false,
        error: null,
        activities: verifiedActivities,
        preferences: verifiedPreferences,
      }));
      return true;
    } catch (cause) {
      commit(owner, lifecycle, (state) => ({
        ...state,
        loading: false,
        activities: null,
        preferences: null,
        error: publicErrorMessage(cause, 'activities'),
      }));
      return false;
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

  async function perform(
    action: () => Promise<{ error: { message: string } | null; data?: unknown }>,
    success: string,
  ): Promise<boolean> {
    if (!userId || loading || busy || actionLockRef.current) return false;
    const owner = userId;
    const lifecycle = lifecycleRef.current;
    actionLockRef.current = true;
    commit(owner, lifecycle, (state) => ({
      ...state,
      busy: true,
      error: null,
      actionError: null,
      status: null,
    }));
    try {
      const token = authSession?.access_token;
      if (!token || !(await sameActivitiesSession(owner, token))) return false;
      const result = await action();
      if (lifecycleRef.current !== lifecycle || !(await sameActivitiesSession(owner, token)))
        return false;
      if (result.error) {
        // The first of two writes may have succeeded despite a later
        // preference error. Re-read before offering another attempt.
        await refresh(owner, lifecycle);
        commit(owner, lifecycle, (state) => ({
          ...state,
          actionError:
            publicErrorMessage(result.error, 'activities') +
            ' Vérifiez la liste avant de réessayer : une partie de l’action peut déjà être enregistrée.',
        }));
        return false;
      }
      const verified = await refresh(owner, lifecycle);
      if (!verified || lifecycleRef.current !== lifecycle) return false;
      commit(owner, lifecycle, (state) => ({ ...state, status: success }));
      return true;
    } catch (cause) {
      await refresh(owner, lifecycle);
      commit(owner, lifecycle, (state) => ({
        ...state,
        actionError:
          publicErrorMessage(cause, 'activities') +
          ' Vérifiez la liste avant de réessayer : le serveur a pu recevoir la demande.',
      }));
      return false;
    } finally {
      if (lifecycleRef.current === lifecycle) actionLockRef.current = false;
      commit(owner, lifecycle, (state) => ({ ...state, busy: false }));
    }
  }

  const preferredIds = new Set((preferences ?? []).map((item) => item.activity_type_id));

  function toggle(activity: Activity, enabled: boolean) {
    void perform(
      () =>
        enabled
          ? setActivityPreference(supabase, activity.id, preferences?.length ?? 0)
          : removeActivityPreference(supabase, activity.id),
      'Activités fréquentes mises à jour.',
    );
  }

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || busy || loading || actionLockRef.current) return;
    const element = event.currentTarget;
    const form = new FormData(element);
    const label = String(form.get('label') ?? '');
    const owner = userId;
    const lifecycle = lifecycleRef.current;
    const succeeded = await perform(async () => {
      const result = await createCustomActivity(supabase, {
        label,
        supportsDuration: form.get('supportsDuration') === 'on',
        supportsDistance: form.get('supportsDistance') === 'on',
      });
      if (result.error) return { error: result.error };
      const activityId = confirmedNewCustomActivity(result.data, owner);
      if (!activityId) {
        return { error: { message: 'custom_activity_confirmation_missing' } };
      }
      // Creation and preference are separate RPCs: never start the second
      // operation under a rotated JWT or a different account.
      const token = authSession?.access_token;
      if (
        !token ||
        lifecycleRef.current !== lifecycle ||
        !(await sameActivitiesSession(owner, token))
      ) {
        return { error: { message: 'account_changed' } };
      }
      const added = await setActivityPreference(supabase, activityId, preferences?.length ?? 0);
      if (added.error) {
        return { error: added.error };
      }
      return { error: null };
    }, 'Activité personnalisée ajoutée.');
    if (succeeded && lifecycleRef.current === lifecycle && owner === userId) element.reset();
  }

  function hide(activity: Activity) {
    if (
      !userId ||
      busy ||
      loading ||
      activity.is_system ||
      !window.confirm(`Masquer ${activity.label} ? Les anciennes séances restent conservées.`)
    )
      return;
    void perform(() => hideCustomActivity(supabase, activity.id), 'Activité masquée.');
  }

  return (
    <section aria-labelledby="activities-title">
      <h1 id="activities-title">Mes activités</h1>
      <p>
        Les activités fréquentes sont proposées en priorité lors de la création d’une séance.
        Retirer ou masquer une activité ne supprime jamais l’historique des séances.
      </p>
      {loading ? <LoadingState label="Chargement de vos activités…" /> : null}
      {status ? <p role="status">{status}</p> : null}
      {error ? (
        <div>
          <p role="alert">{error}</p>
          <p>
            La liste des activités n’a pas pu être vérifiée. Aucune absence d’activité n’est déduite
            de cet échec.
          </p>
          <button type="button" disabled={busy} onClick={() => setReload((value) => value + 1)}>
            Réessayer le chargement
          </button>
        </div>
      ) : null}
      {actionError ? <p role="alert">{actionError}</p> : null}
      {!loading && !error && activities?.length === 0 ? (
        <p>Aucune activité disponible pour le moment.</p>
      ) : null}
      <h2>Activités disponibles</h2>
      {!loading && !error && activities ? (
        <ul>
          {activities.map((activity) => (
            <li key={activity.id}>
              <label>
                <input
                  type="checkbox"
                  checked={preferredIds.has(activity.id)}
                  disabled={busy}
                  onChange={(event) => toggle(activity, event.target.checked)}
                />{' '}
                {activity.label}
              </label>
              {activity.supports_duration || activity.supports_distance ? (
                <span className="activity-measures">
                  {[
                    activity.supports_duration ? 'durée' : null,
                    activity.supports_distance ? 'distance' : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              ) : null}
              {!activity.is_system ? (
                <>
                  {' '}
                  <button type="button" disabled={busy} onClick={() => hide(activity)}>
                    Masquer
                  </button>
                </>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      <form onSubmit={(event) => void create(event)}>
        <h2>Ajouter une activité personnalisée</h2>
        <p>
          <label>
            Nom <input name="label" required minLength={1} maxLength={80} />
          </label>
        </p>
        <p>
          <label>
            <input type="checkbox" name="supportsDuration" defaultChecked /> La durée est pertinente
          </label>
        </p>
        <p>
          <label>
            <input type="checkbox" name="supportsDistance" /> La distance est pertinente
          </label>
        </p>
        <button type="submit" disabled={busy || loading || Boolean(error)}>
          Ajouter
        </button>
      </form>
      <CustomTagsSection />
    </section>
  );
}
