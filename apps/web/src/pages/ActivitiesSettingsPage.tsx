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
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';

type Activity = {
  id: string;
  label: string;
  is_system: boolean;
  supports_duration: boolean;
  supports_distance: boolean;
  owner_user_id: string | null;
};
type Preference = { activity_type_id: string; sort_order: number };
type ActivitiesView = {
  userId: string | null;
  activities: Activity[] | null;
  preferences: Preference[] | null;
  loading: boolean;
  busy: boolean;
  error: string | null;
  status: string | null;
};

function initialView(userId: string | null): ActivitiesView {
  return {
    userId, activities: null, preferences: null,
    loading: true, busy: false, error: null, status: null,
  };
}

export function ActivitiesSettingsPage() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [stored, setStored] = useState<ActivitiesView>(() => initialView(null));
  const [reload, setReload] = useState(0);
  const lifecycleRef = useRef(0);
  const actionLockRef = useRef(false);
  const {
    activities, preferences, loading, busy, error, status,
  } = visibleAccountState(stored, userId, initialView(userId));

  function commit(owner: string, lifecycle: number, change: (value: ActivitiesView) => ActivitiesView) {
    if (lifecycleRef.current !== lifecycle) return;
    setStored(current =>
      lifecycleRef.current === lifecycle && current.userId === owner
        ? change(current) : current);
  }

  async function refresh(owner: string, lifecycle: number) {
    commit(owner, lifecycle, state => ({
      ...state, loading: true, error: null,
    }));
    try {
      const [activityResult, preferenceResult] = await Promise.all([
        getSystemAndOwnActivityTypes(supabase),
        getMyActivityPreferences(supabase),
      ]);
      if (activityResult.error || preferenceResult.error) {
        commit(owner, lifecycle, state => ({
          ...state,
          loading: false, activities: null, preferences: null,
          error: publicErrorMessage(activityResult.error ?? preferenceResult.error, 'activities'),
        }));
        return;
      }
      commit(owner, lifecycle, state => ({
        ...state, loading: false, error: null,
        activities: (activityResult.data ?? []) as Activity[],
        preferences: (preferenceResult.data ?? []) as Preference[],
      }));
    } catch (cause) {
      commit(owner, lifecycle, state => ({
        ...state, loading: false, activities: null, preferences: null,
        error: publicErrorMessage(cause, 'activities'),
      }));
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
    commit(owner, lifecycle, state => ({ ...state, busy: true, error: null, status: null }));
    try {
      const result = await action();
      if (lifecycleRef.current !== lifecycle) return false;
      if (result.error) {
        // The first of two writes may have succeeded despite a later
        // preference error. Re-read before offering another attempt.
        await refresh(owner, lifecycle);
        commit(owner, lifecycle, state => ({
          ...state,
          error: publicErrorMessage(result.error, 'activities')
            + ' Vérifiez la liste avant de réessayer : une partie de l’action peut déjà être enregistrée.',
        }));
        return false;
      }
      await refresh(owner, lifecycle);
      if (lifecycleRef.current !== lifecycle) return false;
      commit(owner, lifecycle, state => ({ ...state, status: success }));
      return true;
    } catch (cause) {
      await refresh(owner, lifecycle);
      commit(owner, lifecycle, state => ({
        ...state,
        error: publicErrorMessage(cause, 'activities')
          + ' Vérifiez la liste avant de réessayer : le serveur a pu recevoir la demande.',
      }));
      return false;
    } finally {
      if (lifecycleRef.current === lifecycle) actionLockRef.current = false;
      commit(owner, lifecycle, state => ({ ...state, busy: false }));
    }
  }

  const preferredIds = new Set((preferences ?? []).map(item => item.activity_type_id));

  function toggle(activity: Activity, enabled: boolean) {
    void perform(
      () => enabled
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
      const row = result.data as { id: string } | null;
      if (!row?.id) {
        return { error: { message: 'custom_activity_confirmation_missing' } };
      }
      // Do not issue a second write under a different Auth identity.
      if (lifecycleRef.current !== lifecycle) return { error: { message: 'account_changed' } };
      const added = await setActivityPreference(supabase, row.id, preferences?.length ?? 0);
      if (added.error) {
        return { error: added.error };
      }
      return { error: null };
    }, 'Activité personnalisée ajoutée.');
    if (succeeded && lifecycleRef.current === lifecycle && owner === userId) element.reset();
  }

  function hide(activity: Activity) {
    if (!userId || busy || loading || activity.is_system
      || !window.confirm(`Masquer ${activity.label} ? Les anciennes séances restent conservées.`)) return;
    void perform(
      () => hideCustomActivity(supabase, activity.id),
      'Activité masquée.',
    );
  }

  return <section aria-labelledby="activities-title">
    <h1 id="activities-title">Mes activités</h1>
    <p>Les activités fréquentes sont proposées en priorité lors de la création d’une séance. Retirer ou masquer une activité ne supprime jamais l’historique des séances.</p>
    {loading ? <p role="status">Chargement de vos activités…</p> : null}
    {status ? <p role="status">{status}</p> : null}
    {error ? <div>
      <p role="alert">{error}</p>
      <p>La liste des activités n’a pas pu être vérifiée. Aucune absence d’activité n’est déduite de cet échec.</p>
      <button type="button" disabled={busy} onClick={() => setReload(value => value + 1)}>Réessayer le chargement</button>
    </div> : null}
    {!loading && !error && activities?.length === 0
      ? <p>Aucune activité disponible pour le moment.</p> : null}
    <h2>Activités disponibles</h2>
    {!loading && !error && activities ? <ul>{activities.map(activity => <li key={activity.id}>
      <label><input type="checkbox" checked={preferredIds.has(activity.id)} disabled={busy}
        onChange={event => toggle(activity, event.target.checked)} /> {activity.label}</label>
      {activity.supports_duration ? ' — durée' : ''}
      {activity.supports_distance ? ' — distance' : ''}
      {!activity.is_system ? <> {' '}<button type="button" disabled={busy}
        onClick={() => hide(activity)}>Masquer</button></> : null}
    </li>)}</ul> : null}
    <form onSubmit={event => void create(event)}>
      <h2>Ajouter une activité personnalisée</h2>
      <p><label>Nom <input name="label" required minLength={1} maxLength={80}/></label></p>
      <p><label><input type="checkbox" name="supportsDuration" defaultChecked /> La durée est pertinente</label></p>
      <p><label><input type="checkbox" name="supportsDistance" /> La distance est pertinente</label></p>
      <button type="submit" disabled={busy || loading || Boolean(error)}>Ajouter</button>
    </form>
  </section>;
}
