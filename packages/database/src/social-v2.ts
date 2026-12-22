import type { SupabaseClient } from '@supabase/supabase-js';

// RPC du social V2 (migrations 0125 à 0129). Les écritures passent toutes par RPC.

export type PostVisibility = 'friends' | 'close_friends' | 'private';
export type CommentMode = 'salon' | 'cloisonne';

export type PostReactionKey = 'motivating' | 'steady' | 'well_adapted' | 'milestone';

export interface FeedPost {
  id: string;
  author_user_id: string;
  author_display: string;
  is_mine: boolean;
  body: string;
  /** Seulement pour l'auteur ; null pour les lecteurs. */
  visibility: PostVisibility | null;
  photo_path: string | null;
  created_at: string;
  edited_at: string | null;
  comment_count: number;
  /** Totaux par réaction ; on ne sait jamais qui a réagi. */
  reactions: Partial<Record<PostReactionKey, number>>;
  my_reaction: PostReactionKey | null;
}

export interface PostComment {
  id: string;
  /** Null si l'auteur n'est ni soi-même ni un ami : jamais cliquable. */
  author_user_id: string | null;
  author_display: string;
  is_mine: boolean;
  is_post_author: boolean;
  private_to_post_author: boolean;
  body: string;
  created_at: string;
  edited_at: string | null;
}

export async function getFeed(client: SupabaseClient, limit = 15, before: string | null = null) {
  return client.rpc('get_feed', { p_limit: limit, p_before: before });
}

export async function createPost(
  client: SupabaseClient,
  input: { body: string; visibility?: PostVisibility; photoPath?: string | null },
) {
  return client.rpc('create_post', {
    p_body: input.body,
    p_visibility: input.visibility ?? 'friends',
    p_photo_path: input.photoPath ?? null,
  });
}

export async function updatePost(
  client: SupabaseClient,
  postId: string,
  changes: { body?: string; visibility?: PostVisibility },
) {
  return client.rpc('update_post', {
    p_post_id: postId,
    p_body: changes.body ?? null,
    p_visibility: changes.visibility ?? null,
  });
}

/** Retourne le chemin de la photo à supprimer du stockage (ou null). */
export async function deletePost(client: SupabaseClient, postId: string) {
  return client.rpc('delete_post', { p_post_id: postId });
}

export async function getPostComments(client: SupabaseClient, postId: string) {
  return client.rpc('get_post_comments', { p_post_id: postId });
}

export async function createComment(
  client: SupabaseClient,
  input: { postId: string; body: string; privateToPostAuthor?: boolean },
) {
  return client.rpc('create_comment', {
    p_post_id: input.postId,
    p_body: input.body,
    p_private_to_post_author: input.privateToPostAuthor ?? false,
  });
}

/** Une réaction par personne : une autre la remplace, null la retire. */
export async function reactToPost(
  client: SupabaseClient,
  postId: string,
  key: PostReactionKey | null,
) {
  return client.rpc('react_to_post', { p_post_id: postId, p_reaction_key: key });
}

export async function updateComment(client: SupabaseClient, commentId: string, body: string) {
  return client.rpc('update_comment', { p_comment_id: commentId, p_body: body });
}

export async function deleteComment(client: SupabaseClient, commentId: string) {
  return client.rpc('delete_comment', { p_comment_id: commentId });
}

export async function setCommentMode(client: SupabaseClient, mode: CommentMode) {
  return client.rpc('set_comment_mode', { p_mode: mode });
}

export async function setPostPhoto(client: SupabaseClient, postId: string, photoPath: string) {
  return client.rpc('set_post_photo', { p_post_id: postId, p_photo_path: photoPath });
}

/** Retourne le chemin de la photo à supprimer du stockage. */
export async function removePostPhoto(client: SupabaseClient, postId: string) {
  return client.rpc('remove_post_photo', { p_post_id: postId });
}

const PHOTO_BUCKET = 'post-photos';

/** Envoie une photo déjà compressée (WebP ≤ 100 Ko) sous `<uid>/<uuid>.webp`. */
export async function uploadPostPhoto(client: SupabaseClient, path: string, file: Blob) {
  return client.storage.from(PHOTO_BUCKET).upload(path, file, {
    contentType: 'image/webp',
    upsert: false,
  });
}

export async function removeStoredPostPhoto(client: SupabaseClient, path: string) {
  return client.storage.from(PHOTO_BUCKET).remove([path]);
}

/** URL signée de courte durée : seuls les lecteurs autorisés en obtiennent une. */
export async function signPostPhoto(client: SupabaseClient, path: string, expiresInSeconds = 300) {
  return client.storage.from(PHOTO_BUCKET).createSignedUrl(path, expiresInSeconds);
}

// --- Sorties locales (0127) ---

export interface OutingResult {
  id: string;
  title: string;
  commune_id: string;
  commune_name: string;
  distance_km: number;
  weekday: number;
  start_time: string;
  activity_key: string | null;
  activity_label: string;
  duration_minutes: number;
  route_km: number | null;
  is_public: boolean;
  organizer_display: string;
  is_mine: boolean;
  participants_count: number;
  joined: boolean;
}

export interface CommuneHit {
  id: string;
  name: string;
  department: string;
  population: number | null;
}

/** Recherche par préfixe (insensible aux accents) dans le référentiel INSEE ; 2 caractères minimum. */
export async function searchCommunes(client: SupabaseClient, query: string, limit = 8) {
  return client.rpc('search_communes', { p_query: query, p_limit: limit });
}

export async function searchOutings(client: SupabaseClient, communeId: string, radiusKm: number) {
  return client.rpc('search_outings', { p_commune_id: communeId, p_radius_km: radiusKm });
}

export async function createOuting(
  client: SupabaseClient,
  input: {
    title: string;
    communeId: string;
    weekday: number;
    startTime: string;
    activityTypeId: string;
    durationMinutes: number;
    distanceKm?: number | null;
    isPublic?: boolean;
  },
) {
  return client.rpc('create_outing', {
    p_title: input.title,
    p_commune_id: input.communeId,
    p_weekday: input.weekday,
    p_start_time: input.startTime,
    p_activity_type_id: input.activityTypeId,
    p_duration_minutes: input.durationMinutes,
    p_distance_km: input.distanceKm ?? null,
    p_is_public: input.isPublic ?? false,
  });
}

/** Vrai si la sortie est maintenant dans ma semaine-type. */
export async function joinOuting(client: SupabaseClient, outingId: string) {
  return client.rpc('join_outing', { p_outing_id: outingId });
}

/** Le créneau quitte aussi ma semaine-type, sauf avec `keepSlot`. */
export async function leaveOuting(client: SupabaseClient, outingId: string, keepSlot = false) {
  return client.rpc('leave_outing', { p_outing_id: outingId, p_keep_slot: keepSlot });
}

export async function cancelOuting(client: SupabaseClient, outingId: string) {
  return client.rpc('cancel_outing', { p_outing_id: outingId });
}

// --- Défis (0128) ---

export type ChallengeFormat =
  'relative_effort' | 'week_contract' | 'bingo' | 'crossed_caps' | 'team_vs_team' | 'community';

export interface ChallengeSummary {
  id: string;
  format: ChallengeFormat;
  title: string;
  starts_on: string;
  ends_on: string;
  my_status: 'invited' | 'accepted';
  cancelled: boolean;
  my_pct: number | null;
}

export async function listMyChallenges(client: SupabaseClient) {
  return client.rpc('list_my_challenges');
}

export async function getChallenge(client: SupabaseClient, challengeId: string) {
  return client.rpc('get_challenge', { p_challenge_id: challengeId });
}

export async function createChallenge(
  client: SupabaseClient,
  input: {
    format: Exclude<ChallengeFormat, 'community'>;
    title: string;
    startsOn: string;
    endsOn: string;
    metric?: 'km' | 'minutes' | 'sessions';
    mode?: 'coop' | 'duel';
    targetValue?: number | null;
    goalLabel?: string | null;
  },
) {
  return client.rpc('create_challenge', {
    p_format: input.format,
    p_title: input.title,
    p_starts_on: input.startsOn,
    p_ends_on: input.endsOn,
    p_metric: input.metric ?? 'sessions',
    p_mode: input.mode ?? 'coop',
    p_target_value: input.targetValue ?? null,
    p_goal_label: input.goalLabel ?? null,
  });
}

export async function inviteToChallenge(
  client: SupabaseClient,
  challengeId: string,
  userId: string,
  team: number | null = null,
) {
  return client.rpc('invite_to_challenge', {
    p_challenge_id: challengeId,
    p_user_id: userId,
    p_team: team,
  });
}

export async function respondChallenge(
  client: SupabaseClient,
  challengeId: string,
  accept: boolean,
  targetValue: number | null = null,
  goalLabel: string | null = null,
) {
  return client.rpc('respond_challenge', {
    p_challenge_id: challengeId,
    p_accept: accept,
    p_target_value: targetValue,
    p_goal_label: goalLabel,
  });
}

/** « Équipe contre équipe » : chacun choisit la sienne, une seule fois. */
export async function chooseMyChallengeTeam(
  client: SupabaseClient,
  challengeId: string,
  team: 1 | 2,
) {
  return client.rpc('choose_my_challenge_team', { p_challenge_id: challengeId, p_team: team });
}

export type TeamAffinity = 'any' | 'with' | 'against';
export type TeamPlace = { user_id: string; team: 1 | 2 };

/** Répartition équilibrée proposée à qui a créé le défi. N'enregistre rien. */
export async function suggestChallengeTeams(
  client: SupabaseClient,
  challengeId: string,
  affinity: TeamAffinity,
) {
  return client.rpc('suggest_challenge_teams', {
    p_challenge_id: challengeId,
    p_affinity: affinity,
  });
}

export async function applyChallengeTeams(
  client: SupabaseClient,
  challengeId: string,
  places: readonly TeamPlace[],
) {
  return client.rpc('apply_challenge_teams', {
    p_challenge_id: challengeId,
    p_user_ids: places.map((place) => place.user_id),
    p_teams: places.map((place) => place.team),
  });
}

export async function joinCommunityChallenge(client: SupabaseClient, challengeId: string) {
  return client.rpc('join_community_challenge', { p_challenge_id: challengeId });
}

export async function leaveChallenge(client: SupabaseClient, challengeId: string) {
  return client.rpc('leave_challenge', { p_challenge_id: challengeId });
}

export async function setChallengeCapProgress(
  client: SupabaseClient,
  challengeId: string,
  pct: number,
) {
  return client.rpc('set_challenge_cap_progress', { p_challenge_id: challengeId, p_pct: pct });
}

export async function setBingoCell(
  client: SupabaseClient,
  challengeId: string,
  cell: number,
  done: boolean,
) {
  return client.rpc('set_bingo_cell', { p_challenge_id: challengeId, p_cell: cell, p_done: done });
}

export async function cancelChallenge(client: SupabaseClient, challengeId: string) {
  return client.rpc('cancel_challenge', { p_challenge_id: challengeId });
}
