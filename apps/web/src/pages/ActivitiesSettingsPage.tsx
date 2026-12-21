import { LoadingState, useUndo } from '@myrte/ui';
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
  const undo = useUndo();
  const [hidden, setHidden] = useState<string[]>([]);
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
    if (!userId || busy || loading || activity.is_system) return;
    // L'activité disparaît tout de suite ; elle n'est masquée pour de bon qu'au bout de 5 secondes.
    setHidden((ids) => [...ids, activity.id]);
    const show = () => setHidden((ids) => ids.filter((id) => id !== activity.id));
    undo({
      message: `« ${activity.label} » masquée. Vos anciennes séances sont gardées.`,
      onUndo: show,
      commit: async () => {
        await perform(() => hideCustomActivity(supabase, activity.id), 'Activité masquée.');
        show();
      },
    });
  }

  const shown = !loading || activities ? (error ? null : activities) : null;
  const system = shown?.filter((activity) => activity.is_system) ?? [];
  const custom =
    shown?.filter((activity) => !activity.is_system && !hidden.includes(activity.id)) ?? [];

  return (
    <section className="ak-page ak-settings" aria-labelledby="activities-title">
      <header className="ak-head">
        <h1 id="activities-title" className="h1">
          Mes activités
        </h1>
        <p>Touchez celles que vous pratiquez : elles sont proposées en premier.</p>
      </header>
      {loading && !activities ? <LoadingState label="Chargement de vos activités…" /> : null}
      {status ? (
        <p role="status" className="ak-saved">
          {status}
        </p>
      ) : null}
      {error ? (
        <div className="ak-stack">
          <p role="alert">{error}</p>
          <p>
            La liste des activités n’a pas pu être vérifiée. Aucune absence d’activité n’est déduite
            de cet échec.
          </p>
          <button
            type="button"
            className="btn soft"
            disabled={busy}
            onClick={() => setReload((value) => value + 1)}
          >
            Réessayer le chargement
          </button>
        </div>
      ) : null}
      {actionError ? <p role="alert">{actionError}</p> : null}
      {shown?.length === 0 ? <p>Aucune activité disponible pour le moment.</p> : null}
      {system.length > 0 ? (
        <fieldset className="ak-chips">
          <legend className="sr">Activités disponibles</legend>
          {system.map((activity) => (
            <label key={activity.id}>
              <input
                type="checkbox"
                checked={preferredIds.has(activity.id)}
                disabled={busy || loading}
                onChange={(event) => toggle(activity, event.target.checked)}
              />
              {activity.label}
            </label>
          ))}
        </fieldset>
      ) : null}
      {custom.length > 0 ? (
        <section className="ak-block" aria-labelledby="custom-activities-title">
          <h2 id="custom-activities-title" className="h3">
            Ajoutées par vous
          </h2>
          <ul className="ak-list">
            {custom.map((activity) => (
              <li key={activity.id} className="ak-own">
                <label className="ak-switch">
                  <span>{activity.label}</span>
                  <input
                    type="checkbox"
                    checked={preferredIds.has(activity.id)}
                    disabled={busy || loading}
                    onChange={(event) => toggle(activity, event.target.checked)}
                  />
                </label>
                <button
                  type="button"
                  className="btn line"
                  aria-label={`Masquer ${activity.label}`}
                  disabled={busy || loading}
                  onClick={() => hide(activity)}
                >
                  Masquer
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <details className="more-details">
        <summary>Ajouter une activité</summary>
        <form className="ak-form" onSubmit={(event) => void create(event)}>
          <div className="ak-field">
            <label htmlFor="activity-name">Nom</label>
            <input id="activity-name" name="label" required minLength={1} maxLength={80} />
          </div>
          <fieldset className="ak-chips">
            <legend>Ce que vous notez</legend>
            <label>
              <input type="checkbox" name="supportsDuration" defaultChecked />
              La durée
            </label>
            <label>
              <input type="checkbox" name="supportsDistance" />
              La distance
            </label>
          </fieldset>
          <button type="submit" className="btn now" disabled={busy || loading || Boolean(error)}>
            Ajouter
          </button>
        </form>
      </details>
      <CustomTagsSection />
    </section>
  );
}
