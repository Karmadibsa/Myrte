import { LoadingState, StarIcon, useUndo } from '@myrte/ui';
import { Avatar } from '../social/Avatar';
import { useCirclePhotos } from '../social/circle-photos';
import { FindPeople } from '../social/FindPeople';
import { MyCode } from '../social/MyCode';
import { PersonRow, ShortList, type Reaction } from '../social/PersonRow';
import { InviteByEmail } from '../social/InviteByEmail';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Link } from '../app/Link';
import {
  acceptFriendInvite,
  createFriendInvite,
  createSupportRequest,
  closeSupportRequest,
  getActiveFriendInvites,
  getCircleRelationships,
  getEncouragementInbox,
  getMyProfile,
  getCloseFriendRequests,
  getSocialReactionCatalog,
  getSocialRecentActivity,
  getSocialPlannedSessions,
  getSupportRequestInbox,
  getMySentSupportRequests,
  requestFoundFriendship,
  requestFriendship,
  revokeFriendInvite,
  respondFriendship,
  respondSupportRequest,
  sendEncouragement,
  setCloseFriend,
  type CloseFriendRequest,
} from '@myrte/database';
import { formatDayLabel, formatPlannedWeek, hourLabel } from '../lib/format-planned';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { socialErrorMessage } from '../lib/social-errors';
import { normalizeFriendHandle, normalizeFriendInviteToken } from '../lib/friend-invite';
import { appUrl } from '../lib/base-path';
import { useAuth } from '../auth/AuthProvider';

type Relationship = {
  friendship_id: string;
  other_user_id: string;
  display_name: string;
  social_handle: string | null;
  relationship_status: 'pending' | 'accepted';
  request_direction: 'incoming' | 'outgoing' | 'none';
  is_close_friend: boolean;
  can_request_support: boolean;
};
type Activity = {
  session_id: string;
  owner_user_id: string;
  owner_display_name: string;
  activity_label: string | null;
  result_status: string | null;
  duration_minutes: number | null;
  distance_meters: number | null;
  feeling_score: number | null;
  was_moved: boolean;
  was_cancelled: boolean;
  reason_labels: string[];
};
type PlannedSocialSession = {
  session_id: string;
  owner_user_id: string;
  owner_display_name: string;
  activity_label: string | null;
  planned_date: string | null;
  planned_time: string | null;
  planned_week_start: string | null;
};
const RESULT_LABEL: Record<string, string> = {
  completed_as_planned: 'réalisée comme prévu',
  completed_plus: 'réalisée, et plus que prévu',
  completed_adapted: 'réalisée avec adaptation',
  completed_spontaneous: 'spontanée',
  cancelled: 'annulée',
};
type SupportInbox = {
  support_request_id: string;
  requester_display_name: string;
  created_at: string;
  closed_at: string | null;
  response_reaction_key: string | null;
};
type SentSupportRequest = {
  support_request_id: string;
  created_at: string;
  closed_at: string | null;
  recipient_count: number;
  responded_count: number;
};
type Encouragement = {
  encouragement_id: string;
  sender_display_name: string;
  reaction_key: string;
  created_at: string;
};

const FRIENDS_SHOWN = 5;
const LINES_SHOWN = 3;

function activityDetail(item: Activity) {
  return [
    item.was_cancelled
      ? 'annulée'
      : item.result_status
        ? (RESULT_LABEL[item.result_status] ?? 'résultat enregistré')
        : 'résultat non partagé',
    item.duration_minutes !== null ? `${item.duration_minutes}\u00a0min` : null,
    item.distance_meters !== null
      ? `${(item.distance_meters / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })}\u00a0km`
      : null,
    item.feeling_score !== null
      ? `ressenti\u00a0${item.feeling_score > 0 ? '+' : ''}${item.feeling_score}`
      : null,
    item.was_moved ? 'déplacée auparavant' : null,
    item.reason_labels.length > 0 ? `raisons : ${item.reason_labels.join(', ')}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

function plannedDetail(session: PlannedSocialSession) {
  const day = session.planned_date
    ? formatDayLabel(session.planned_date)
    : session.planned_week_start
      ? formatPlannedWeek(session.planned_week_start)
      : 'jour libre';
  return session.planned_time ? `${day} à ${hourLabel(session.planned_time)}` : day;
}

function inviteTokenFromHash() {
  if (typeof window === 'undefined' || !window.location.hash.startsWith('#')) return '';
  return (
    normalizeFriendInviteToken(new URLSearchParams(window.location.hash.slice(1)).get('invite')) ??
    ''
  );
}

function friendHandleFromHash() {
  if (typeof window === 'undefined' || !window.location.hash.startsWith('#')) return '';
  return normalizeFriendHandle(new URLSearchParams(window.location.hash.slice(1)).get('ami')) ?? '';
}

export function CirclePage() {
  const { user } = useAuth();
  // React remounts the entire private Circle state immediately for a
  // different Auth identity; no old invitations, requests or feed can flash.
  if (!user) return <p role="status">Connexion au Cercle…</p>;
  return <AccountCircle key={user.id} userId={user.id} />;
}

function AccountCircle({ userId }: { userId: string }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [closeRequests, setCloseRequests] = useState<CloseFriendRequest[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [plannedSessions, setPlannedSessions] = useState<PlannedSocialSession[]>([]);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [supportInbox, setSupportInbox] = useState<SupportInbox[]>([]);
  const [sentSupportRequests, setSentSupportRequests] = useState<SentSupportRequest[]>([]);
  const [encouragements, setEncouragements] = useState<Encouragement[]>([]);
  const [selectedSupportRecipients, setSelectedSupportRecipients] = useState<string[]>([]);
  const [supportClientRequestId, setSupportClientRequestId] = useState(() => crypto.randomUUID());
  const [encouragementRequestIds, setEncouragementRequestIds] = useState<Record<string, string>>(
    {},
  );
  const [activeInvites, setActiveInvites] = useState<
    Array<{
      id: string;
      expires_at: string;
      used_count: number;
      max_uses: number;
      created_at: string;
    }>
  >([]);
  const [newInviteToken, setNewInviteToken] = useState<string | null>(null);
  const [inviteToken, setInviteToken] = useState(inviteTokenFromHash);
  // Une invitation reçue ouvre tout de suite le volet « Ajouter un ami ».
  const [addOpen, setAddOpen] = useState(
    () => inviteTokenFromHash() !== '' || friendHandleFromHash() !== '',
  );
  const [friendHandle, setFriendHandle] = useState(friendHandleFromHash);
  useEffect(() => {
    if (inviteToken || friendHandle) setAddOpen(true);
  }, [inviteToken, friendHandle]);
  const [busy, setBusy] = useState(false);
  // null = inconnu (chargement ou échec) : on n'affiche rien plutôt qu'une fausse alerte.
  const [needsHandle, setNeedsHandle] = useState<boolean | null>(null);
  const [myHandle, setMyHandle] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    getMyProfile(supabase)
      .then((r) => {
        if (!alive || r.error) return;
        setNeedsHandle(!r.data?.social_handle);
        setMyHandle(r.data?.social_handle ?? null);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [userId]);
  const undo = useUndo();
  const photos = useCirclePhotos();
  const [hiddenInviteIds, setHiddenInviteIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  // Après la première lecture, la page reste en place pendant une relecture.
  const [loaded, setLoaded] = useState(false);
  const activeRef = useRef(false);
  const refreshVersionRef = useRef(0);
  // A state update is not synchronous; prevent double clicks before React renders.
  const actionLockedRef = useRef(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Échec d'une action : la page reste affichée pour vérifier les données relues.
  const [actionError, setActionError] = useState<string | null>(null);

  async function refresh(): Promise<boolean> {
    const version = ++refreshVersionRef.current;
    if (!activeRef.current) return false;
    setLoading(true);
    setError(null);
    try {
      const [
        relationshipResult,
        activityResult,
        plannedResult,
        reactionResult,
        supportResult,
        sentSupportResult,
        encouragementResult,
        invitesResult,
        closeResult,
      ] = await Promise.all([
        getCircleRelationships(supabase),
        getSocialRecentActivity(supabase),
        getSocialPlannedSessions(supabase),
        getSocialReactionCatalog(supabase),
        getSupportRequestInbox(supabase),
        getMySentSupportRequests(supabase),
        getEncouragementInbox(supabase),
        getActiveFriendInvites(supabase),
        getCloseFriendRequests(supabase),
      ]);
      if (!activeRef.current || version !== refreshVersionRef.current) return false;
      const failed = [
        relationshipResult,
        activityResult,
        plannedResult,
        reactionResult,
        supportResult,
        sentSupportResult,
        encouragementResult,
        invitesResult,
        closeResult,
      ].find((result) => result.error);
      if (failed?.error) {
        setError(publicErrorMessage(failed.error, 'home'));
        return false;
      }
      // Never mix newly loaded records from B with partial/stale records
      // from A. A failed projection blocks the complete private dashboard.
      setRelationships((relationshipResult.data ?? []) as Relationship[]);
      setCloseRequests((closeResult.data ?? []) as CloseFriendRequest[]);
      setActivity((activityResult.data ?? []) as Activity[]);
      setPlannedSessions((plannedResult.data ?? []) as PlannedSocialSession[]);
      setReactions((reactionResult.data ?? []) as Reaction[]);
      setSupportInbox((supportResult.data ?? []) as SupportInbox[]);
      setSentSupportRequests((sentSupportResult.data ?? []) as SentSupportRequest[]);
      setEncouragements((encouragementResult.data ?? []) as Encouragement[]);
      setActiveInvites((invitesResult.data ?? []) as typeof activeInvites);
      setLoaded(true);
      return true;
    } catch (cause) {
      if (activeRef.current && version === refreshVersionRef.current)
        setError(publicErrorMessage(cause, 'home'));
      return false;
    } finally {
      if (activeRef.current && version === refreshVersionRef.current) setLoading(false);
    }
  }

  // Keep the invitation in the controlled form, but strip the one-time
  // secret from the visible URL/history as soon as the Circle loads.
  useEffect(() => {
    if (!location.hash.startsWith('#')) return;
    const params = new URLSearchParams(location.hash.slice(1));
    if (!params.has('invite') && !params.has('ami')) return;
    if (params.has('invite'))
      setInviteToken(normalizeFriendInviteToken(params.get('invite')) ?? '');
    else setFriendHandle(normalizeFriendHandle(params.get('ami')) ?? '');
    navigate(
      { pathname: location.pathname, search: location.search, hash: '' },
      {
        replace: true,
        state: null,
      },
    );
  }, [location.hash, location.pathname, location.search, navigate]);

  useEffect(() => {
    activeRef.current = true;
    void refresh();
    return () => {
      activeRef.current = false;
      refreshVersionRef.current += 1;
    };
  }, [userId]);

  const incoming = relationships.filter(
    (relationship) =>
      relationship.relationship_status === 'pending' &&
      relationship.request_direction === 'incoming',
  );
  const outgoing = relationships.filter(
    (relationship) =>
      relationship.relationship_status === 'pending' &&
      relationship.request_direction === 'outgoing',
  );
  // Une relation en cours de retrait (5 s pour annuler) n'est plus montrée comme une amie.
  const settled = (location.state as { settled?: number; failed?: boolean } | null) ?? null;
  const leavingId = (location.state as { leaving?: string } | null)?.leaving;
  const accepted = relationships.filter(
    (relationship) =>
      relationship.relationship_status === 'accepted' && relationship.friendship_id !== leavingId,
  );
  // Un retrait ou un blocage différé vient de se terminer : on recharge les données réelles.
  const settledAt = settled?.settled;
  const settledFailed = settled?.failed;
  useEffect(() => {
    if (!settledAt) return;
    void (async () => {
      await refresh();
      // Réponse non confirmée : on ne prétend pas que rien n'a changé, la liste rechargée fait foi.
      if (settledFailed && activeRef.current)
        setActionError(
          'Le retrait ou le blocage n’a pas pu être confirmé. Vérifiez la liste ci-dessous.',
        );
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settledAt]);
  const supportEligible = useMemo(
    () => accepted.filter((relationship) => relationship.can_request_support),
    [accepted],
  );

  async function runAction(
    action: () => Promise<{ error: { message: string } | null }>,
    success: string,
  ) {
    if (actionLockedRef.current || loading || error || !activeRef.current) return false;
    actionLockedRef.current = true;
    setBusy(true);
    setError(null);
    setActionError(null);
    setStatusMessage(null);
    try {
      const result = await action();
      if (!activeRef.current) return false;
      const current = await refresh();
      if (!activeRef.current) return false;
      if (result.error) {
        setActionError(
          socialErrorMessage(result.error) +
            ' Vérifiez les données actualisées avant de renouveler cette action.',
        );
        return false;
      }
      if (!current) return false;
      setStatusMessage(success);
      return true;
    } catch (cause) {
      if (activeRef.current) {
        await refresh();
        if (activeRef.current)
          setActionError(
            socialErrorMessage(cause) +
              ' Vérifiez les données actualisées avant de renouveler cette action.',
          );
      }
      return false;
    } finally {
      actionLockedRef.current = false;
      if (activeRef.current) setBusy(false);
    }
  }

  async function onFriendRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const succeeded = await runAction(
      () => requestFriendship(supabase, { socialHandle: friendHandle }),
      'Demande envoyée.',
    );
    if (succeeded) setFriendHandle('');
  }

  async function onCreateInvite() {
    if (actionLockedRef.current || loading || error || !activeRef.current) return;
    actionLockedRef.current = true;
    setBusy(true);
    setError(null);
    setActionError(null);
    setStatusMessage(null);

    try {
      const result = await createFriendInvite(supabase, 168);
      if (!activeRef.current) return;
      if (result.error) {
        // A failed transport request can still have created an invite.
        // Never claim the token was created or silently retry a new create.
        setActionError(
          'La création de l’invitation n’a pas pu être confirmée. Consultez vos invitations actives avant une nouvelle tentative. Si une ancienne invitation apparaît sans code, vous pouvez la révoquer.',
        );
        return;
      }

      const row = Array.isArray(result.data) ? result.data[0] : result.data;
      if (typeof row?.token !== 'string' || !/^[0-9a-f]{64}$/.test(row.token)) {
        setActionError(
          'Le serveur n’a pas fourni de code utilisable. Consultez vos invitations actives avant d’en créer une nouvelle.',
        );
        return;
      }
      setNewInviteToken(row.token);
      setStatusMessage(
        'Invitation privée créée. Le code n’est affiché qu’ici : partagez-le uniquement avec la personne concernée.',
      );
      await refresh();
    } catch {
      setActionError(
        'La création de l’invitation n’a pas pu être confirmée. Vérifiez la liste de vos invitations actives avant de recommencer : une requête réseau interrompue peut avoir été traitée par le serveur.',
      );
    } finally {
      actionLockedRef.current = false;
      if (activeRef.current) setBusy(false);
    }
  }

  async function onRefreshInvites() {
    if (actionLockedRef.current || loading || error || !activeRef.current) return;
    actionLockedRef.current = true;
    setBusy(true);
    setError(null);
    setActionError(null);
    try {
      const result = await getActiveFriendInvites(supabase);
      if (!activeRef.current) return;
      if (result.error) {
        setActionError(publicErrorMessage(result.error, 'social'));
        return;
      }
      setActiveInvites((result.data ?? []) as typeof activeInvites);
      setStatusMessage(
        'Liste des invitations actualisée. Un code déjà envoyé ne peut pas être réaffiché.',
      );
    } catch (cause) {
      setActionError(publicErrorMessage(cause, 'social'));
    } finally {
      actionLockedRef.current = false;
      if (activeRef.current) setBusy(false);
    }
  }

  async function onAcceptInvite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = normalizeFriendInviteToken(inviteToken);
    if (!token) {
      setActionError(
        'Ce code d’invitation ne semble pas valide. Vérifiez le code reçu et réessayez.',
      );
      return;
    }
    const succeeded = await runAction(
      () => acceptFriendInvite(supabase, token),
      'Invitation acceptée. Vous êtes maintenant amis.',
    );
    if (succeeded) {
      setInviteToken('');
      // The fragment was already removed on entry to the Circle.
    }
  }

  function toggleSupportRecipient(userId: string, checked: boolean) {
    setSelectedSupportRecipients((current) =>
      checked ? [...current, userId] : current.filter((id) => id !== userId),
    );
    setSupportClientRequestId(crypto.randomUUID());
  }

  async function onSupportRequest() {
    if (selectedSupportRecipients.length === 0) {
      setActionError('Choisissez au moins un Ami proche disponible.');
      return;
    }

    const succeeded = await runAction(
      () =>
        createSupportRequest(supabase, {
          recipientUserIds: selectedSupportRecipients,
          clientRequestId: supportClientRequestId,
        }),
      'Demande d’encouragement envoyée.',
    );

    if (succeeded) {
      setSelectedSupportRecipients([]);
      setSupportClientRequestId(crypto.randomUUID());
    }
  }

  async function onEncouragement(
    recipientUserId: string,
    reactionKey: Reaction['key'],
    sessionId?: string,
  ) {
    const key = `${recipientUserId}:${reactionKey}:${sessionId ?? 'general'}`;
    const clientRequestId = encouragementRequestIds[key] ?? crypto.randomUUID();

    if (!encouragementRequestIds[key]) {
      setEncouragementRequestIds((current) => ({ ...current, [key]: clientRequestId }));
    }

    const succeeded = await runAction(
      () =>
        sendEncouragement(supabase, {
          recipientUserId,
          reactionKey,
          sessionId,
          clientRequestId,
        }),
      'Encouragement envoyé.',
    );

    if (succeeded) {
      setEncouragementRequestIds((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
    return succeeded;
  }

  if (loading && !loaded)
    return (
      <section className="ak-page" aria-labelledby="circle-title">
        <h1 id="circle-title" className="h1">
          Cercle
        </h1>
        <LoadingState label="Chargement du Cercle…" />
      </section>
    );
  if (error)
    return (
      <section className="ak-page" aria-labelledby="circle-title">
        <h1 id="circle-title" className="h1">
          Cercle
        </h1>
        <p role="alert">{error}</p>
        <p>Les relations et les activités partagées n’ont pas pu être vérifiées.</p>
        <button type="button" className="btn soft" disabled={busy} onClick={() => void refresh()}>
          Réessayer le chargement
        </button>
      </section>
    );

  const closeAsked = (relationship: Relationship) =>
    closeRequests.some(
      (r) => r.direction === 'outgoing' && r.other_user_id === relationship.other_user_id,
    );
  const closeIncoming = accepted.filter((relationship) =>
    closeRequests.some(
      (r) => r.direction === 'incoming' && r.other_user_id === relationship.other_user_id,
    ),
  );
  const askClose = (relationship: Relationship, enabled: boolean) => {
    const answering = closeIncoming.includes(relationship);
    void runAction(
      () => setCloseFriend(supabase, relationship.other_user_id, enabled),
      !answering
        ? `Demande envoyée à ${relationship.display_name}.`
        : enabled
          ? `${relationship.display_name} et vous êtes amis proches.`
          : 'Vous restez simples amis.',
    );
  };
  // Droit à l'erreur : la demande disparaît, le refus n'est envoyé qu'après 5 s.
  const refuse = (id: string) => {
    setHiddenInviteIds((ids) => [...ids, id]);
    undo({
      message: 'Demande refusée',
      onUndo: () => setHiddenInviteIds((ids) => ids.filter((x) => x !== id)),
      commit: async () => {
        let failed: boolean;
        try {
          failed = Boolean((await respondFriendship(supabase, id, false)).error);
        } catch {
          failed = true;
        }
        if (!activeRef.current) return;
        await refresh();
        if (!activeRef.current) return;
        if (failed) {
          setHiddenInviteIds((ids) => ids.filter((x) => x !== id));
          setActionError('Le refus a échoué : la demande reste en attente.');
        } else {
          setStatusMessage('Demande refusée.');
        }
      },
    });
  };
  // Les réponses à un Coup de mou n'ont de sens que si quelqu'un l'a demandé.
  const cheers = reactions.filter((reaction) => !reaction.key.startsWith('boost_'));
  // À un Coup de mou, on répond d'abord par un mot qui allège ; « Bravo » n'y a pas de sens.
  const answers = reactions.filter(
    (reaction) => reaction.key === 'courage' || reaction.key.startsWith('boost_'),
  );
  const reactionLabel = (key: string) =>
    reactions.find((reaction) => reaction.key === key)?.label_fr ?? key;
  const friends = [...accepted].sort(
    (a, b) =>
      Number(b.is_close_friend) - Number(a.is_close_friend) ||
      a.display_name.localeCompare(b.display_name, 'fr'),
  );
  const requests = incoming.filter(
    (relationship) => !hiddenInviteIds.includes(relationship.friendship_id),
  );
  // Une demande sans réponse passe avant celles déjà traitées.
  const waiting = (request: SupportInbox) => !request.response_reaction_key && !request.closed_at;
  const inbox = [...supportInbox].sort((a, b) => Number(waiting(b)) - Number(waiting(a)));
  const openSent = sentSupportRequests.filter((request) => !request.closed_at);
  const closedSent = sentSupportRequests.filter((request) => request.closed_at);
  const hasNews =
    outgoing.length +
      activity.length +
      plannedSessions.length +
      encouragements.length +
      sentSupportRequests.length >
    0;
  const quiet =
    sentSupportRequests.length +
      supportInbox.length +
      encouragements.length +
      plannedSessions.length +
      activity.length ===
    0;

  return (
    <section className="ak-page ak-circle" aria-labelledby="circle-title">
      <header className="ak-head">
        <h1 id="circle-title" className="h1">
          Cercle
        </h1>
        <p className="lead">Facultatif et sans classement. On s’y encourage entre proches.</p>
      </header>
      {needsHandle ? (
        <aside className="circle-card" aria-labelledby="handle-title">
          <h2 id="handle-title">Choisissez votre identifiant</h2>
          <p>
            Vos proches vous retrouvent grâce à un identifiant que vous choisissez. Il n’est demandé
            qu’ici, à la première utilisation du Cercle, et vous pouvez le changer ensuite.
          </p>
          <Link className="btn now" to="/profil">
            Choisir mon identifiant
          </Link>
        </aside>
      ) : null}
      {statusMessage ? (
        <p role="status" className="ak-saved">
          {statusMessage}
        </p>
      ) : null}
      {actionError ? <p role="alert">{actionError}</p> : null}

      {closeIncoming.map((relationship) => (
        <section
          key={relationship.friendship_id}
          className="ak-card"
          aria-label={`${relationship.display_name} vous propose de devenir amis proches`}
        >
          <h2 className="h3">{relationship.display_name} vous propose de devenir amis proches</h2>
          <p>
            Chacun verra ce que l’autre réserve à ses amis proches, et pourra lui demander un coup
            de pouce.
          </p>
          <div className="ak-after-actions">
            <button
              type="button"
              className="btn now"
              disabled={busy}
              onClick={() => askClose(relationship, true)}
            >
              Accepter
            </button>
            <button
              type="button"
              className="btn soft"
              disabled={busy}
              onClick={() => askClose(relationship, false)}
            >
              Refuser
            </button>
          </div>
        </section>
      ))}

      <div className="ak-cols circle-grid">
        <div className="ak-col">
          {requests.length > 0 ? (
            <section aria-labelledby="incoming-title">
              <h2 id="incoming-title">Demandes d’ami</h2>
              <ul className="ak-friends">
                {requests.map((relationship) => (
                  <li key={relationship.friendship_id}>
                    <div className="ak-friend-who">
                      <Avatar name={relationship.display_name} photo={undefined} />
                      <span>
                        <strong>{relationship.display_name}</strong>
                        {relationship.social_handle ? (
                          <small>@{relationship.social_handle}</small>
                        ) : null}
                      </span>
                    </div>
                    <div className="ak-after-actions">
                      <button
                        type="button"
                        className="btn now"
                        disabled={busy}
                        onClick={() =>
                          void runAction(
                            () => respondFriendship(supabase, relationship.friendship_id, true),
                            'Demande acceptée.',
                          )
                        }
                      >
                        Accepter
                      </button>
                      <button
                        type="button"
                        className="btn soft"
                        disabled={busy}
                        onClick={() => refuse(relationship.friendship_id)}
                      >
                        Refuser
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {inbox.length > 0 ? (
            <section aria-labelledby="support-inbox-title">
              <h2 id="support-inbox-title">Coups de mou</h2>
              <ShortList
                shown={Math.max(1, inbox.filter(waiting).length)}
                noun={['demande', 'demandes']}
                items={inbox.map((request) =>
                  waiting(request) ? (
                    <PersonRow
                      key={request.support_request_id}
                      name={request.requester_display_name}
                      photo={undefined}
                      title={`${request.requester_display_name} a demandé un encouragement.`}
                      action="Répondre"
                      cheers={answers}
                      busy={busy}
                      onCheer={(key) =>
                        runAction(
                          () => respondSupportRequest(supabase, request.support_request_id, key),
                          'Réponse envoyée.',
                        )
                      }
                    />
                  ) : (
                    <li key={request.support_request_id}>
                      <p>
                        {request.requester_display_name} a demandé un encouragement.
                        {request.response_reaction_key
                          ? ` Réponse : « ${reactionLabel(request.response_reaction_key)} »`
                          : ' Demande fermée.'}
                      </p>
                    </li>
                  ),
                )}
              />
            </section>
          ) : null}

          <section aria-labelledby="friends-title">
            <h2 id="friends-title">Amis</h2>
            {friends.length === 0 ? (
              <>
                <p>Vous n’avez encore aucun ami dans Myrte.</p>
                <p className="muted">
                  Un proche peut vous encourager, ou bouger avec vous. Il ne voit que ce que vous
                  partagez.
                </p>
                {addOpen ? null : (
                  <button type="button" className="btn now big" onClick={() => setAddOpen(true)}>
                    Inviter un proche
                  </button>
                )}
              </>
            ) : (
              <ShortList
                shown={FRIENDS_SHOWN}
                noun={['ami', 'amis']}
                items={friends.map((relationship) => (
                  <PersonRow
                    key={relationship.friendship_id}
                    name={relationship.display_name}
                    photo={photos.get(relationship.other_user_id)}
                    to={`/cercle/${relationship.friendship_id}`}
                    detail={
                      relationship.is_close_friend ? (
                        <>
                          <StarIcon size={14} /> Ami proche
                        </>
                      ) : closeAsked(relationship) ? (
                        'Ami proche : demande envoyée'
                      ) : null
                    }
                    cheers={cheers}
                    busy={busy}
                    onCheer={(key) => onEncouragement(relationship.other_user_id, key)}
                  />
                ))}
              />
            )}
          </section>

          <details
            className="more-details circle-add"
            hidden={friends.length === 0 && !addOpen}
            open={addOpen}
            onToggle={(event) => setAddOpen(event.currentTarget.open)}
          >
            <summary>Ajouter un ami</summary>
            {addOpen ? (
              <FindPeople
                busy={busy}
                onAdd={(person) =>
                  runAction(
                    () => requestFoundFriendship(supabase, person.user_id),
                    'Demande envoyée.',
                  )
                }
              />
            ) : null}
            <form className="circle-card" onSubmit={onFriendRequest} aria-busy={busy}>
              <h2>Ajouter par identifiant exact</h2>
              <label>
                Identifiant exact{' '}
                <input
                  name="socialHandle"
                  value={friendHandle}
                  onChange={(event) => setFriendHandle(event.target.value)}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  minLength={3}
                  maxLength={30}
                />
              </label>{' '}
              <button type="submit" disabled={busy}>
                Envoyer une demande
              </button>
            </form>
            {myHandle ? <MyCode handle={myHandle} /> : null}
            <section className="circle-card" aria-labelledby="private-invite-title">
              <h2 id="private-invite-title">Invitation privée</h2>
              <p>Le lien est privé, sert une seule fois et expire après 7 jours.</p>
              <button type="button" disabled={busy} onClick={() => void onCreateInvite()}>
                Créer une invitation privée
              </button>{' '}
              <button
                type="button"
                className="ak-pill"
                disabled={busy}
                onClick={() => void onRefreshInvites()}
              >
                Actualiser les invitations
              </button>
              {newInviteToken ? (
                <div>
                  <p>
                    <strong>Code temporaire :</strong> <code>{newInviteToken}</code>
                  </p>
                  <p>
                    <strong>Lien :</strong>{' '}
                    <code>{`${appUrl('/cercle')}#invite=${encodeURIComponent(newInviteToken)}`}</code>
                  </p>
                  <InviteByEmail token={newInviteToken} />
                </div>
              ) : null}
              {activeInvites.length > 0 ? (
                <ul className="ak-friends">
                  {activeInvites
                    .filter((invite) => !hiddenInviteIds.includes(invite.id))
                    .map((invite) => (
                      <li key={invite.id}>
                        Invitation valable jusqu’au{' '}
                        {new Date(invite.expires_at).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'long',
                        })}{' '}
                        <button
                          type="button"
                          className="ak-pill"
                          disabled={busy}
                          onClick={() => {
                            // Droit à l'erreur : l'invitation disparaît, la révocation n'est validée qu'après 5 s.
                            setHiddenInviteIds((ids) => [...ids, invite.id]);
                            undo({
                              message: 'Invitation révoquée',
                              onUndo: () =>
                                setHiddenInviteIds((ids) => ids.filter((id) => id !== invite.id)),
                              commit: async () => {
                                // Indépendant de la page : la révocation part même si on a quitté le Cercle.
                                let failed: boolean;
                                try {
                                  const result = await revokeFriendInvite(supabase, invite.id);
                                  failed = Boolean(result.error);
                                } catch {
                                  failed = true;
                                }
                                if (!activeRef.current) return;
                                // On rafraîchit d'abord : refresh() efface les messages, le résultat s'affiche après.
                                await refresh();
                                if (!activeRef.current) return;
                                if (failed) {
                                  setHiddenInviteIds((ids) => ids.filter((id) => id !== invite.id));
                                  setActionError(
                                    'La révocation a échoué : l’invitation reste active. Réessayez.',
                                  );
                                } else {
                                  setStatusMessage('Invitation révoquée.');
                                }
                              },
                            });
                          }}
                        >
                          Révoquer
                        </button>
                      </li>
                    ))}
                </ul>
              ) : null}
              <form onSubmit={onAcceptInvite}>
                <label>
                  Code d’invitation{' '}
                  <input
                    name="inviteToken"
                    value={inviteToken}
                    onChange={(event) => setInviteToken(event.target.value)}
                    required
                    minLength={64}
                    maxLength={64}
                    pattern="[0-9a-f]{64}"
                  />
                </label>{' '}
                <button type="submit" disabled={busy}>
                  Accepter l’invitation
                </button>
              </form>
            </section>
          </details>

          {accepted.length > 0 ? (
            <details className="more-details circle-ask">
              <summary>Demander un encouragement</summary>
              <div className="circle-card">
                {supportEligible.length === 0 ? (
                  <p className="muted">
                    Vous pourrez le demander à un ami proche. Ouvrez la fiche d’un ami pour lui
                    proposer de le devenir.
                  </p>
                ) : (
                  <>
                    <fieldset className="ak-picks">
                      <legend>À qui le demander ?</legend>
                      {supportEligible.map((relationship) => (
                        <label key={relationship.other_user_id} className="ak-pick">
                          <input
                            type="checkbox"
                            checked={selectedSupportRecipients.includes(relationship.other_user_id)}
                            onChange={(event) =>
                              toggleSupportRecipient(
                                relationship.other_user_id,
                                event.target.checked,
                              )
                            }
                          />
                          {relationship.display_name}
                        </label>
                      ))}
                    </fieldset>
                    <button
                      type="button"
                      className="btn soft"
                      disabled={busy || selectedSupportRecipients.length === 0}
                      onClick={() => void onSupportRequest()}
                    >
                      Envoyer la demande
                    </button>
                  </>
                )}
              </div>
            </details>
          ) : null}
        </div>
        {hasNews ? (
          <div className="ak-col">
            {outgoing.length > 0 ? (
              <section aria-labelledby="outgoing-title">
                <h2 id="outgoing-title">Demandes envoyées</h2>
                <ul className="ak-friends">
                  {outgoing.map((relationship) => (
                    <li key={relationship.friendship_id} className="ak-friend">
                      <strong>{relationship.display_name}</strong>
                      <span className="muted">en attente</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {activity.length > 0 ? (
              <section aria-labelledby="activity-title">
                <h2 id="activity-title">Ils ont bougé</h2>
                <ShortList
                  shown={LINES_SHOWN}
                  noun={['activité', 'activités']}
                  items={activity.map((item) => (
                    <PersonRow
                      key={item.session_id}
                      name={item.owner_display_name}
                      photo={photos.get(item.owner_user_id)}
                      title={`${item.owner_display_name} · ${item.activity_label ?? 'Activité'}`}
                      detail={activityDetail(item)}
                      cheers={cheers}
                      busy={busy}
                      onCheer={(key) => onEncouragement(item.owner_user_id, key, item.session_id)}
                    />
                  ))}
                />
              </section>
            ) : null}

            {plannedSessions.length > 0 ? (
              <section aria-labelledby="planned-circle-title">
                <h2 id="planned-circle-title">C’est prévu</h2>
                <ShortList
                  shown={LINES_SHOWN}
                  noun={['activité', 'activités']}
                  items={plannedSessions.map((session) => (
                    <PersonRow
                      key={session.session_id}
                      name={session.owner_display_name}
                      photo={photos.get(session.owner_user_id)}
                      title={`${session.owner_display_name} · ${session.activity_label ?? 'Activité'}`}
                      detail={plannedDetail(session)}
                    />
                  ))}
                />
              </section>
            ) : null}

            {encouragements.length > 0 ? (
              <section aria-labelledby="encouragement-inbox-title">
                <h2 id="encouragement-inbox-title">Encouragements reçus</h2>
                <ShortList
                  shown={LINES_SHOWN}
                  noun={['encouragement', 'encouragements']}
                  items={encouragements.map((item) => (
                    <li key={item.encouragement_id}>
                      <p>
                        <strong>{item.sender_display_name}</strong> : «{' '}
                        {reactionLabel(item.reaction_key)} »
                      </p>
                    </li>
                  ))}
                />
              </section>
            ) : null}

            {sentSupportRequests.length > 0 ? (
              <section aria-labelledby="sent-support-title">
                <h2 id="sent-support-title">Mes demandes d’encouragement</h2>
                <ShortList
                  shown={Math.max(1, openSent.length)}
                  noun={['demande', 'demandes']}
                  items={[...openSent, ...closedSent].map((request) => (
                    <li key={request.support_request_id} className="ak-friend">
                      <span>
                        {new Date(request.created_at).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'long',
                        })}{' '}
                        · {request.responded_count}/{request.recipient_count} réponse
                        {request.responded_count > 1 ? 's' : ''}
                        {request.closed_at ? ' · fermée' : ''}
                      </span>
                      {request.closed_at ? null : (
                        <button
                          type="button"
                          className="ak-pill"
                          disabled={busy}
                          onClick={() =>
                            void runAction(
                              () => closeSupportRequest(supabase, request.support_request_id),
                              'Demande fermée.',
                            )
                          }
                        >
                          Fermer la demande
                        </button>
                      )}
                    </li>
                  ))}
                />
              </section>
            ) : null}
          </div>
        ) : null}
      </div>
      {quiet && accepted.length > 0 ? (
        <p className="muted">Rien de nouveau pour l’instant. Les encouragements arriveront ici.</p>
      ) : null}
      <p className="ak-fine">
        On vous retrouve avec votre identifiant exact, ou par votre nom seulement si vous
        l’acceptez. Ce choix et les personnes bloquées : dans{' '}
        <Link to="/parametres/confidentialite">Confidentialité</Link>.
      </p>
    </section>
  );
}
