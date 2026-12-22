import { ChevronLeftIcon, LoadingState, StarIcon, useUndo } from '@myrte/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Link } from '../app/Link';
import { Tabs, tabPanel } from '../app/Tabs';
import {
  blockUser,
  clearPersonSharingOverride,
  getCircleRelationships,
  getCloseFriendRequests,
  getEffectiveSharingForPerson,
  getPersonNotificationPreferences,
  getSocialProfileSummary,
  getPersonSharingOverrides,
  removeFriendship,
  setCloseFriend,
  setPersonNotificationPreference,
  setPersonSharingOverride,
  clearPersonNotificationPreference,
  type CloseFriendRequest,
  type NotificationCategory,
  type SharingPermissionKey,
} from '@myrte/database';
import { FriendGoals } from '../goals/FriendGoals';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import { Avatar } from '../social/Avatar';
import { useCirclePhotos } from '../social/circle-photos';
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

const TABS = [
  { id: 'link', label: 'Relation' },
  { id: 'share', label: 'Partage' },
  { id: 'alerts', label: 'Alertes' },
] as const;
type Tab = (typeof TABS)[number]['id'];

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
  closeRequest: CloseFriendRequest['direction'] | null;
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
    closeRequest: null,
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
  const photos = useCirclePhotos();
  const [stored, setStored] = useState<RelationView>(() => initialView(null, null));
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState<Tab>('link');
  const lifecycleRef = useRef(0);
  const activeOwnerRef = useRef(userId);
  const activeRelationRef = useRef(relationId);
  activeOwnerRef.current = userId;
  activeRelationRef.current = relationId;
  const writeLockRef = useRef(false);
  const view = visibleRelationState(stored, userId, relationId, initialView(userId, relationId));
  const {
    relationship,
    closeRequest,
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

      const [overrideResult, effectiveResult, notificationResult, profileResult, closeResult] =
        await Promise.all([
          getPersonSharingOverrides(supabase, relation.other_user_id),
          getEffectiveSharingForPerson(supabase, relation.other_user_id),
          getPersonNotificationPreferences(supabase, relation.other_user_id),
          getSocialProfileSummary(supabase, relation.other_user_id),
          getCloseFriendRequests(supabase),
        ]);

      const failure =
        overrideResult.error ||
        effectiveResult.error ||
        notificationResult.error ||
        profileResult.error ||
        closeResult.error;
      if (failure) throw failure;
      // All five projections must be valid together. Never display old
      // effective permissions beside a freshly changed relation.
      commit(owner, requestedId, lifecycle, (previous) => ({
        ...previous,
        relationship: relation,
        closeRequest:
          ((closeResult.data ?? []) as CloseFriendRequest[]).find(
            (request) => request.other_user_id === relation.other_user_id,
          )?.direction ?? null,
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

  function askCloseFriend(enabled: boolean, confirmation: string) {
    if (!relationship) return;
    void act(() => setCloseFriend(supabase, relationship.other_user_id, enabled), confirmation);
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

  const name = relationship.display_name;

  return (
    <section className="ak-page" aria-labelledby="relation-title">
      <header className="ak-head">
        <Link to="/cercle" className="ak-back">
          <ChevronLeftIcon size={18} />
          Retour au Cercle
        </Link>
        <div className="ak-person">
          <Avatar name={name} photo={photos.get(relationship.other_user_id)} />
          <h1 id="relation-title" className="h1">
            {name}
          </h1>
        </div>
        <p className="lead ak-handle">
          {relationship.social_handle
            ? `@${relationship.social_handle}`
            : 'Aucun identifiant public affiché.'}
        </p>
      </header>
      <Tabs
        name="relation"
        label="Volets de la relation"
        items={TABS}
        value={tab}
        onChange={setTab}
      />
      {error ? <p role="alert">{error}</p> : null}
      {status ? (
        <p role="status" className="ak-saved">
          {status}
        </p>
      ) : null}

      <div {...tabPanel('relation', 'link', tab)}>
        {socialProfile?.goal_text ? (
          <section className="ak-card" aria-labelledby="shared-goal-title">
            <h2 id="shared-goal-title" className="h3">
              Son objectif
            </h2>
            <p>{socialProfile.goal_text}</p>
          </section>
        ) : null}
        <FriendGoals ownerId={relationship.other_user_id} />
        <section className="ak-card" aria-labelledby="close-title">
          <h2 id="close-title" className="h3 ak-close-title">
            <StarIcon size={20} />
            <span>
              {relationship.is_close_friend
                ? 'Vous êtes amis proches'
                : closeRequest === 'incoming'
                  ? `${name} vous propose de devenir amis proches`
                  : closeRequest === 'outgoing'
                    ? 'Demande envoyée'
                    : 'Devenir amis proches'}
            </span>
          </h2>
          <p>
            {closeRequest === 'outgoing'
              ? `Rien ne change tant que ${name} n’a pas accepté.`
              : relationship.is_close_friend
                ? 'Chacun voit ce que l’autre réserve à ses amis proches, et peut lui demander un coup de pouce.'
                : 'Il faut l’accord des deux. Chacun verra ce que l’autre réserve à ses amis proches, et pourra lui demander un coup de pouce.'}
          </p>
          <div className="ak-after-actions">
            {relationship.is_close_friend ? (
              <button
                type="button"
                className="btn soft"
                disabled={busy}
                onClick={() => askCloseFriend(false, 'Vous êtes redevenus simples amis.')}
              >
                Redevenir simples amis
              </button>
            ) : closeRequest === 'outgoing' ? (
              <button
                type="button"
                className="btn soft"
                disabled={busy}
                onClick={() => askCloseFriend(false, 'Demande retirée.')}
              >
                Retirer ma demande
              </button>
            ) : closeRequest === 'incoming' ? (
              <>
                <button
                  type="button"
                  className="btn now"
                  disabled={busy}
                  onClick={() => askCloseFriend(true, 'Vous êtes amis proches.')}
                >
                  Accepter
                </button>
                <button
                  type="button"
                  className="btn soft"
                  disabled={busy}
                  onClick={() => askCloseFriend(false, 'Vous restez simples amis.')}
                >
                  Refuser
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn now"
                disabled={busy}
                onClick={() => askCloseFriend(true, 'Demande envoyée.')}
              >
                Envoyer la demande
              </button>
            )}
          </div>
        </section>
        <div className="ak-after-actions">
          <button type="button" className="btn soft" disabled={busy} onClick={remove}>
            Retirer de mes amis
          </button>
          <button type="button" className="btn soft ak-danger" disabled={busy} onClick={block}>
            Bloquer
          </button>
        </div>
      </div>

      <div {...tabPanel('relation', 'share', tab)}>
        <p className="ak-fine">
          Ce que {name} voit de vous. « Mon réglage » suit vos{' '}
          <Link to="/parametres/confidentialite">réglages de partage</Link>.
        </p>
        <ul className="ak-list">
          {permissions.map((permission) => {
            const override = overrideMap.has(permission.key)
              ? overrideMap.get(permission.key)
                ? 'allow'
                : 'deny'
              : 'inherit';
            return (
              <li key={permission.key} className="ak-rule">
                <span>
                  {permission.label}
                  <small>{effectiveMap.get(permission.key) ? 'Visible' : 'Masqué'}</small>
                </span>
                <select
                  aria-label={`${permission.label} — exception`}
                  value={override}
                  disabled={busy}
                  onChange={(event) =>
                    updateOverride(
                      permission.key,
                      event.target.value as 'inherit' | 'allow' | 'deny',
                    )
                  }
                >
                  <option value="inherit">Mon réglage</option>
                  <option value="allow">Toujours montrer</option>
                  <option value="deny">Ne jamais montrer</option>
                </select>
              </li>
            );
          })}
        </ul>
      </div>

      <div {...tabPanel('relation', 'alerts', tab)}>
        <p className="ak-fine">
          Les notifications que vous recevez de {name}. Cela ne change ni l’amitié ni ce que vous
          partagez.
        </p>
        <ul className="ak-list">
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
              <li key={category} className="ak-rule">
                <span>{label}</span>
                <select
                  aria-label={`${label} — notifications`}
                  value={current}
                  disabled={busy}
                  onChange={(event) =>
                    updatePersonNotification(
                      category,
                      event.target.value as 'inherit' | 'allow' | 'deny',
                    )
                  }
                >
                  <option value="inherit">Mon réglage</option>
                  <option value="allow">Toujours recevoir</option>
                  <option value="deny">Ne pas recevoir</option>
                </select>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
