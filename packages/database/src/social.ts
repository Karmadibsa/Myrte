import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CreateSupportRequestInput,
  RequestFriendshipInput,
  SendEncouragementInput,
  SocialReactionKey,
} from '@myrte/domain';

export async function requestFriendship(client: SupabaseClient, input: RequestFriendshipInput) {
  return client.rpc('request_friendship_by_handle', { p_social_handle: input.socialHandle });
}

export interface FoundPerson {
  user_id: string;
  display_name: string;
  image_webp: string | null;
  mutual_friends: number;
  relation: 'none' | 'friend' | 'sent' | 'received';
}

/** Personnes qui acceptent d'être trouvées ; sans texte, celles avec des amis en commun. */
export async function findPeople(client: SupabaseClient, query: string | null) {
  return client.rpc('find_people', { p_query: query });
}

/** Demande d'ami vers une personne trouvée par la recherche. */
export async function requestFoundFriendship(client: SupabaseClient, userId: string) {
  return client.rpc('request_friendship_found', { p_user_id: userId });
}

export async function getMyNameSearch(client: SupabaseClient) {
  return client.rpc('get_my_name_search');
}

export async function setMyNameSearch(client: SupabaseClient, accepted: boolean) {
  return client.rpc('set_my_name_search', { p_accepted: accepted });
}

export async function respondFriendship(
  client: SupabaseClient,
  friendshipId: string,
  accept: boolean,
) {
  return client.rpc('respond_friendship', { p_friendship_id: friendshipId, p_accept: accept });
}

export async function removeFriendship(client: SupabaseClient, friendshipId: string) {
  return client.rpc('remove_friendship', { p_friendship_id: friendshipId });
}

export interface HomeCircle {
  /** Coups de mou d'amis proches, encore sans réponse. */
  support: { id: string; name: string }[];
  /** Encouragements et réponses à mes Coups de mou reçus depuis la dernière visite. */
  words: { name: string; label: string }[];
  /** Amis proches qui ont bougé aujourd'hui, selon ce qu'ils partagent. */
  active: { user_id: string; name: string; activity_label: string | null }[];
  /** Sorties annulées par leur organisateur, encore dans ma semaine-type. */
  cancelled_outings: { id: string; title: string; weekday: number; start_time: string }[];
  new_comments: number;
  new_reactions: number;
  requests: number;
}

/** `since` : dernière visite du Cercle, connue de cet appareil seulement. */
export async function getHomeCircle(client: SupabaseClient, since: string | null) {
  return client.rpc('get_home_circle', { p_since: since });
}

/** Vignette WebP en base64, ou null pour la retirer. */
export async function setMyProfilePhoto(client: SupabaseClient, imageWebp: string | null) {
  return client.rpc('set_my_profile_photo', { p_image_webp: imageWebp });
}

/** Ma photo et celles de mes amis. */
export async function getCirclePhotos(client: SupabaseClient) {
  return client.rpc('get_circle_photos');
}

export interface CloseFriendRequest {
  other_user_id: string;
  direction: 'incoming' | 'outgoing';
  created_at: string;
}

/** Demandes d'ami proche en attente, envoyées et reçues. */
export async function getCloseFriendRequests(client: SupabaseClient) {
  return client.rpc('get_close_friend_requests');
}

/**
 * Ami proche est un accord : `true` demande ou accepte, `false` retire, refuse ou met fin pour
 * les deux. Renvoie vrai si l'accord existe à la sortie.
 */
export async function setCloseFriend(
  client: SupabaseClient,
  friendUserId: string,
  enabled: boolean,
) {
  return client.rpc('set_close_friend', { p_friend_user_id: friendUserId, p_enabled: enabled });
}

export async function blockUser(client: SupabaseClient, targetUserId: string) {
  return client.rpc('block_user', { p_target_user_id: targetUserId });
}

export async function unblockUser(client: SupabaseClient, targetUserId: string) {
  return client.rpc('unblock_user', { p_target_user_id: targetUserId });
}

export async function sendEncouragement(client: SupabaseClient, input: SendEncouragementInput) {
  return client.rpc('send_encouragement_idempotent', {
    p_recipient_user_id: input.recipientUserId,
    p_reaction_key: input.reactionKey,
    p_session_id: input.sessionId ?? null,
    p_client_request_id: input.clientRequestId,
  });
}

export async function getSocialProfileSummary(client: SupabaseClient, ownerUserId: string) {
  return client.rpc('get_social_profile_summary', { p_owner_user_id: ownerUserId });
}

export async function getSocialRecentActivity(client: SupabaseClient, limit = 20) {
  return client.rpc('get_social_recent_activity', { p_limit: limit });
}

export async function getSocialPlannedSessions(client: SupabaseClient, limit = 20) {
  return client.rpc('get_social_planned_sessions', { p_limit: limit });
}

export async function getSocialReactionCatalog(client: SupabaseClient) {
  return client.from('social_reaction_catalog').select('*').eq('active', true).order('sort_order');
}

export async function createSupportRequest(
  client: SupabaseClient,
  input: CreateSupportRequestInput,
) {
  return client.rpc('create_support_request_idempotent', {
    p_recipient_user_ids: input.recipientUserIds,
    p_client_request_id: input.clientRequestId,
  });
}

export async function respondSupportRequest(
  client: SupabaseClient,
  supportRequestId: string,
  reactionKey: SocialReactionKey,
) {
  return client.rpc('respond_support_request', {
    p_support_request_id: supportRequestId,
    p_reaction_key: reactionKey,
  });
}

export async function closeSupportRequest(client: SupabaseClient, supportRequestId: string) {
  return client.rpc('close_support_request', { p_support_request_id: supportRequestId });
}

export async function getCircleRelationships(client: SupabaseClient) {
  return client.rpc('get_circle_relationships');
}

export async function getMyBlockedUsers(client: SupabaseClient) {
  return client.rpc('get_my_blocked_users');
}

export async function getSupportRequestInbox(client: SupabaseClient, limit = 20) {
  return client.rpc('get_support_request_inbox', { p_limit: limit });
}

export async function getMySentSupportRequests(client: SupabaseClient, limit = 20) {
  return client.rpc('get_my_sent_support_requests', { p_limit: limit });
}

export async function getEncouragementInbox(client: SupabaseClient, limit = 20) {
  return client.rpc('get_encouragement_inbox', { p_limit: limit });
}

export async function createFriendInvite(client: SupabaseClient, expiresHours = 168) {
  return client.rpc('create_friend_invite', { p_expires_hours: expiresHours });
}

export async function getActiveFriendInvites(client: SupabaseClient) {
  return client.rpc('get_active_friend_invites');
}

export async function revokeFriendInvite(client: SupabaseClient, inviteId: string) {
  return client.rpc('revoke_friend_invite', { p_invite_id: inviteId });
}

export async function acceptFriendInvite(client: SupabaseClient, token: string) {
  return client.rpc('accept_friend_invite', { p_token: token });
}
