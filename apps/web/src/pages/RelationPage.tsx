import { LoadingState, useUndo } from '@myrte/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Link } from '../app/Link';
import {
  blockUser,
  clearPersonSharingOverride,
  getCircleRelationships,
  getEffectiveSharingForPerson,
  getPersonNotificationPreferences,
  getSocialProfileSummary,
  getPersonSharingOverrides,
  removeFriendship,
  setCloseFriend,
  setPersonNotificationPreference,
  setPersonSharingOverride,
  clearPersonNotificationPreference,
  type NotificationCategory,
  type SharingPermissionKey,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import { visibleRelationState } from '../social/relation-state';
import { publicErrorMessage } from '../lib/user-errors';
import { BASE_PATH } from '../lib/base-path';

const permissions: Array<{ key: SharingPermissionKey; label: string }> = [
  { key: 'completed_activity', label: 'Activité réalisée' },
  { key: 'activity_type', label: 'Type d’activité' },
  { key: 'result_status', label: 'Résultat de séance' },
  { key: 'planned_activity', label: 'Activité prévue' },
  { key: 'planned_day', label: 'Jour prévu' },
  { key: 'planned_exact_time', label: 'Heure prévue' },
  { key: 'duration_distance', label: 'Durée et distance' },
  { key: 'moved_cancelled', label: 'Déplacement ou annulation' },
  { key: 'goal_text', label: 'Objectif' },
  { key: 'feeling', label: 'Ressenti' },
  { key: 'reasons', label: 'Raisons d’écart' },
];

type Relationship = {
  friendship_id: string;
  other_user_id: string;
  display_name: string;
  social_handle: string | null;
  relationship_status: string;
  is_close_friend: boolean;
};
type Override = { permission_key: SharingPermissionKey; allowed: boolean };
type Effective = { permission_key: SharingPermissionKey; allowed: boolean };
type PersonNotificationPreference = { category: NotificationCategory; enabled: boolean };
type SocialProfileSummary = { goal_text: string | null };

type RelationView = {
  userId: string | null;
  relationId: string | null;
  relationship: Relationship | null;
  overrides: Override[];
  effective: Effective[] | null;
  personNotifications: PersonNotificationPreference[];
  socialProfile: SocialProfileSummary | null;
  loading: boolean;
  busy: boolean;
  error: string | null;
  status: string | null;
};

function initialView(userId: string | null, relationId: string | null): RelationView {
  return {
    userId,
    relationId,
    relationship: null,
    overrides: [],
    effective: null,
    personNotifications: [],
    socialProfile: null,
    loading: true,
    busy: false,
    error: null,
    status: null,
  };
}

export function RelationPage() {
  const { relationId: routeId } = useParams();
  const relationId = routeId ?? null;
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const navigate = useNavigate();
  const undo = useUndo();
  const [stored, setStored] = useState<RelationView>(() => initialView(null, null));
  const [reload, setReload] = useState(0);
  const lifecycleRef = useRef(0);
  const activeOwnerRef = useRef(userId);
  const activeRelationRef = useRef(relationId);
  activeOwnerRef.current = userId;
  activeRelationRef.current = relationId;
  const writeLockRef = useRef(false);
  const view = visibleRelationState(stored, userId, relationId, initialView(userId, relationId));
  const {
    relationship,
    overrides,
    effective,
    personNotifications,
    socialProfile,
    loading,
    busy,
    error,
    status,
  } = view;

  function commit(
    owner: string,
    requestedId: string,
    lifecycle: number,
    update: (current: RelationView) => RelationView,
  ) {
    if (
      lifecycleRef.current !== lifecycle ||
      activeOwnerRef.current !== owner ||
      activeRelationRef.current !== requestedId
    )
      return;
    setStored((current) =>
      lifecycleRef.current === lifecycle &&
      activeOwnerRef.current === owner &&
      activeRelationRef.current === requestedId &&
      current.userId === owner &&
      current.relationId === requestedId
        ? update(current)
        : current,
    );
  }

  async function refresh(owner: string, requestedId: string, lifecycle: number): Promise<boolean> {
    commit(owner, requestedId, lifecycle, (previous) => ({
      ...previous,
      loading: true,
      error: null,
    }));
    try {
      const relationshipResult = await getCircleRelationships(supabase);
      if (relationshipResult.error) throw relationshipResult.error;
      const relation =
        ((relationshipResult.data ?? []) as Relationship[]).find(
          (item) => item.friendship_id === requestedId,
        ) ?? null;

      if (!relation || relation.relationship_status !== 'accepted') {
        commit(owner, requestedId, lifecycle, (previous) => ({
          ...previous,
          relationship: relation,
          overrides: [],
          effective: [],
          personNotifications: [],
          socialProfile: null,
          error: null,
          loading: false,
        }));
        return true;
      }

      const [overrideResult, effectiveResult, notificationResult, profileResult] =
        await Promise.all([
          getPersonSharingOverrides(supabase, relation.other_user_id),
          getEffectiveSharingForPerson(supabase, relation.other_user_id),
          getPersonNotificationPreferences(supabase, relation.other_user_id),
          getSocialProfileSummary(supabase, relation.other_user_id),
        ]);

      const failure =
        overrideResult.error ||
        effectiveResult.error ||
        notificationResult.error ||
        profileResult.error;
      if (failure) throw failure;
      // All four projections must be valid together. Never display old
      // effective permissions beside a freshly changed relation.
      commit(owner, requestedId, lifecycle, (previous) => ({
        ...previous,
        relationship: relation,
        overrides: (overrideResult.data ?? []) as Override[],
        effective: (effectiveResult.data ?? []) as Effective[],
        personNotifications: (notificationResult.data ?? []) as PersonNotificationPreference[],
        socialProfile: ((profileResult.data ?? []) as SocialProfileSummary[])[0] ?? null,
        loading: false,
        error: null,
      }));
      return true;
    } catch (cause) {
      commit(owner, requestedId, lifecycle, (previous) => ({
        ...previous,
        relationship: null,
        overrides: [],
        effective: null,
        personNotifications: [],
        socialProfile: null,
        loading: false,
        error: publicErrorMessage(cause, 'social'),
      }));
      return false;
    }
  }

  useEffect(() => {
    const lifecycle = ++lifecycleRef.current;
    writeLockRef.current = false;
    setStored(initialView(userId, relationId));
    if (userId && relationId) void refresh(userId, relationId, lifecycle);
    return () => {
      if (lifecycleRef.current === lifecycle) ++lifecycleRef.current;
    };
  }, [userId, relationId, reload]);

  const overrideMap = useMemo(
    () => new Map(overrides.map((item) => [item.permission_key, item.allowed])),
    [overrides],
  );
  const effectiveMap = useMemo(
    () => new Map((effective ?? []).map((item) => [item.permission_key, item.allowed])),
    [effective],
  );
  const personNotificationMap = useMemo(
    () => new Map(personNotifications.map((item) => [item.category, item.enabled])),
    [personNotifications],
  );

  async function act(
    action: () => Promise<{ error: { message: string } | null }>,
    confirmation: string,
    navigateOnSuccess = false,
  ) {
    // A failed write may already be applied remotely. After refresh
    // succeeds, show its error but still permit a deliberate new action.
    // Unverified reads remain blocked because relationship is cleared.
    if (!userId || !relationId || !relationship || loading || busy || writeLockRef.current) return;
    const owner = userId;
    const requestedId = relationId;
    const lifecycle = lifecycleRef.current;
    writeLockRef.current = true;
    commit(owner, requestedId, lifecycle, (previous) => ({
      ...previous,
      busy: true,
      status: null,
      error: null,
    }));
    try {
      const result = await action();
      if (
        lifecycleRef.current !== lifecycle ||
        activeOwnerRef.current !== owner ||
        activeRelationRef.current !== requestedId
      )
        return;
      if (navigateOnSuccess && !result.error) {
        navigate('/cercle', { replace: true });
        return;
      }
      // Network errors do not prove a sensitive permission write failed.
      // Always reconcile server projections before offering a new action.
      const upToDate = await refresh(owner, requestedId, lifecycle);
      commit(owner, requestedId, lifecycle, (previous) => ({
        ...previous,
        error: result.error
          ? publicErrorMessage(result.error, 'social') +
            ' Vérifiez les permissions actualisées avant de réessayer.'
          : upToDate
            ? null
            : previous.error,
        status: result.error || !upToDate ? null : confirmation,
      }));
    } catch (cause) {
      await refresh(owner, requestedId, lifecycle);
      commit(owner, requestedId, lifecycle, (previous) => ({
        ...previous,
        error:
          publicErrorMessage(cause, 'social') +
          ' Vérifiez les permissions actualisées avant de réessayer.',
      }));
    } finally {
      if (
        lifecycleRef.current === lifecycle &&
        activeOwnerRef.current === owner &&
        activeRelationRef.current === requestedId
      )
        writeLockRef.current = false;
      commit(owner, requestedId, lifecycle, (previous) => ({ ...previous, busy: false }));
    }
  }

  function updateOverride(
    permissionKey: SharingPermissionKey,
    value: 'inherit' | 'allow' | 'deny',
  ) {
    if (!relationship) return;
    void act(
      () =>
        value === 'inherit'
          ? clearPersonSharingOverride(supabase, relationship.other_user_id, permissionKey)
          : setPersonSharingOverride(
              supabase,
              relationship.other_user_id,
              permissionKey,
              value === 'allow',
            ),
      'Exception enregistrée.',
    );
  }

  function updatePersonNotification(
    category: NotificationCategory,
    value: 'inherit' | 'allow' | 'deny',
  ) {
    if (!relationship) return;
    void act(
      () =>
        value === 'inherit'
          ? clearPersonNotificationPreference(supabase, relationship.other_user_id, category)
          : setPersonNotificationPreference(
              supabase,
              relationship.other_user_id,
              category,
              value === 'allow',
            ),
      'Préférence de notification enregistrée.',
    );
  }

  function toggleCloseFriend() {
    if (!relationship) return;
    void act(
      () => setCloseFriend(supabase, relationship.other_user_id, !relationship.is_close_friend),
      'Niveau de relation enregistré.',
    );
  }

  // Droit à l'erreur plutôt que fenêtre de confirmation : on revient au Cercle, l'action
  // n'est envoyée qu'après 5 s et « Annuler » la ramène sans rien avoir changé.
  function deferLeaving(message: string, action: () => Promise<unknown>) {
    if (!relationship || busy) return;
    const back = `/cercle/${relationship.friendship_id}`;
    navigate('/cercle', { replace: true, state: { leaving: relationship.friendship_id } });
    undo({
      message,
      onUndo: () => {
        void navigate(back, { replace: true });
      },
      commit: async () => {
        let failed: boolean;
        try {
          const result = (await action()) as { error?: unknown } | undefined;
          failed = Boolean(result?.error);
        } catch {
          failed = true;
        }
        // Si on est toujours dans le Cercle, il se recharge et affiche le résultat réel.
        if (window.location.pathname === `${BASE_PATH}/cercle`) {
          void navigate('/cercle', { replace: true, state: { settled: Date.now(), failed } });
        }
      },
    });
  }

  function remove() {
    if (!relationship) return;
    const { friendship_id: id, display_name: name } = relationship;
    deferLeaving(`${name} retiré de vos amis`, () => removeFriendship(supabase, id));
  }

  function block() {
    if (!relationship) return;
    const { other_user_id: id, display_name: name } = relationship;
    deferLeaving(`${name} bloqué : la relation et les accès seront supprimés`, () =>
      blockUser(supabase, id),
    );
  }

  if (loading) return <LoadingState label="Chargement de la relation…" />;
  if (error && !relationship)
    return (
      <section>
        <h1>Relation</h1>
        <p role="alert">{error}</p>
        <button type="button" onClick={() => setReload((previous) => previous + 1)}>
          Réessayer le chargement
        </button>
        <Link to="/cercle">Retour au Cercle</Link>
      </section>
    );
  if (!relationship || relationship.relationship_status !== 'accepted')
    return (
      <section>
        <h1>Relation indisponible</h1>
        <p>Cette relation n’est pas active ou n’est plus accessible.</p>
        <Link to="/cercle">Retour au Cercle</Link>
      </section>
    );

  return (
    <section aria-labelledby="relation-title">
      <h1 id="relation-title">{relationship.display_name}</h1>
      <p>
        {relationship.social_handle
          ? `@${relationship.social_handle}`
          : 'Aucun identifiant public affiché.'}
      </p>
      {socialProfile?.goal_text ? (
        <section aria-labelledby="shared-goal-title">
          <h2 id="shared-goal-title">Objectif partagé</h2>
          <p>{socialProfile.goal_text}</p>
        </section>
      ) : null}
      <p>
        <Link to="/cercle">Retour au Cercle</Link>
      </p>
      {status ? <p role="status">{status}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      <h2>Niveau de relation</h2>
      <p>
        Cette information indique uniquement comment <strong>vous</strong> classez cette personne.
        Myrte ne révèle pas comment elle vous classe.
      </p>
      <label>
        <input
          type="checkbox"
          checked={relationship.is_close_friend}
          disabled={busy}
          onChange={() => void toggleCloseFriend()}
        />{' '}
        Ami proche
      </label>
      <h2>Ce que cette personne peut voir</h2>
      <p>
        « Hériter » utilise votre réglage général Amis ou Amis proches. La colonne effective montre
        le résultat calculé côté serveur.
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">Information</th>
            <th scope="col">Exception</th>
            <th scope="col">Visible actuellement</th>
          </tr>
        </thead>
        <tbody>
          {permissions.map((permission) => {
            const override = overrideMap.has(permission.key)
              ? overrideMap.get(permission.key)
                ? 'allow'
                : 'deny'
              : 'inherit';
            return (
              <tr key={permission.key}>
                <th scope="row">{permission.label}</th>
                <td>
                  <select
                    aria-label={`${permission.label} — exception`}
                    value={override}
                    disabled={busy}
                    onChange={(event) =>
                      void updateOverride(
                        permission.key,
                        event.target.value as 'inherit' | 'allow' | 'deny',
                      )
                    }
                  >
                    <option value="inherit">Hériter du réglage général</option>
                    <option value="allow">Autoriser pour cette personne</option>
                    <option value="deny">Refuser pour cette personne</option>
                  </select>
                </td>
                <td>{effectiveMap.get(permission.key) ? 'Oui' : 'Non'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <h2>Notifications venant de cette personne</h2>
      <p>
        Ces réglages modifient uniquement les notifications que vous recevez de cette personne. Ils
        ne changent ni l’amitié ni ce qu’elle peut voir.
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">Type</th>
            <th scope="col">Réglage</th>
          </tr>
        </thead>
        <tbody>
          {(
            [
              ['encouragement_received', 'Encouragements'],
              ['support_request_received', 'Demandes d’encouragement'],
            ] as Array<[NotificationCategory, string]>
          ).map(([category, label]) => {
            const current = personNotificationMap.has(category)
              ? personNotificationMap.get(category)
                ? 'allow'
                : 'deny'
              : 'inherit';
            return (
              <tr key={category}>
                <th scope="row">{label}</th>
                <td>
                  <select
                    value={current}
                    disabled={busy}
                    onChange={(event) =>
                      void updatePersonNotification(
                        category,
                        event.target.value as 'inherit' | 'allow' | 'deny',
                      )
                    }
                  >
                    <option value="inherit">Utiliser mon réglage général</option>
                    <option value="allow">Autoriser pour cette personne</option>
                    <option value="deny">Désactiver pour cette personne</option>
                  </select>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <h2>Relation</h2>
      <button type="button" disabled={busy} onClick={() => void remove()}>
        Retirer de mes amis
      </button>{' '}
      <button type="button" disabled={busy} onClick={() => void block()}>
        Bloquer
      </button>
    </section>
  );
}
