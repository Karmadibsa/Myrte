/** Cercle, fil, sorties et défis. */
import { isDoneResult } from '@myrte/domain';
import { communes, distanceKm } from './catalog';
import { nowIso, today } from './dates';
import {
  clock,
  invalid,
  list,
  missing,
  newId,
  numberOrNull,
  text,
  textOrNull,
  type Args,
  type Handler,
} from './rpc';
import { planOuting, unplanOuting } from './handlers-routine';
import type { Challenge, Outing, Participant, Person, Post, World } from './world';

const friend = (world: World, userId: unknown): Person => {
  const row = world.people.find((person) => person.user_id === userId);
  if (!row) throw missing('profile');
  return row;
};
/** Exemple du cahier des charges : quelqu'un qui accepte d'être trouvé, avec deux amis en commun. */
const FINDABLE = {
  user_id: 'd0000000-0000-4000-8000-00000000f1d0',
  display_name: 'Lucas',
  image_webp: null,
  mutual_friends: 2,
};

const nameOf = (world: World, userId: string | null): string =>
  userId === world.user_id
    ? (world.profile?.display_name ?? 'Vous')
    : (world.people.find((person) => person.user_id === userId)?.display_name ?? 'Membre');
const isFriend = (world: World, userId: string) =>
  world.people.some((person) => person.user_id === userId && person.status === 'accepted');

const post = (world: World, id: unknown): Post => {
  const row = world.posts.find((item) => item.id === id);
  if (!row) throw missing('post');
  return row;
};
const ownPost = (world: World, id: unknown): Post => {
  const row = post(world, id);
  if (row.author !== world.user_id) throw missing('post');
  return row;
};
const visiblePosts = (world: World) =>
  world.posts.filter((row) => row.author === world.user_id || isFriend(world, row.author));

const activityOf = (world: World, id: string) => world.activities.find((row) => row.id === id);
const outing = (world: World, id: unknown): Outing => {
  const row = world.outings.find((item) => item.id === id && !item.cancelled);
  if (!row) throw missing('outing');
  return row;
};

const challenge = (world: World, id: unknown): Challenge => {
  const row = world.challenges.find((item) => item.id === id);
  if (!row) throw missing('challenge');
  return row;
};
const mine = (world: World, row: Challenge) =>
  row.participants.find((participant) => participant.user_id === world.user_id);
const active = (participant: Participant) =>
  participant.status === 'invited' || participant.status === 'accepted';

/** Seule la personne qui a créé le défi propose des équipes (migration 0156). */
const ownTeams = (world: World, args: Args): Challenge => {
  const row = challenge(world, args.p_challenge_id);
  if (row.creator !== world.user_id || row.format !== 'team_vs_team' || row.cancelled_at)
    throw missing('challenge');
  return row;
};
const teamIsOpen = (row: Challenge, item: Participant) =>
  row.starts_on > today() || item.team === null || item.status === 'invited';

/** Ce que la personne a vraiment fait dans la démo pendant le défi. */
function actual(world: World, row: Challenge): number {
  return world.sessions
    .filter((session) => {
      const day = (session.actual_started_at ?? session.planned_date ?? '').slice(0, 10);
      return (
        session.result_status !== null &&
        isDoneResult(session.result_status) &&
        day >= row.starts_on &&
        day <= row.ends_on
      );
    })
    .reduce(
      (total, session) =>
        total +
        (row.metric === 'km'
          ? (session.actual_distance_meters ?? 0) / 1000
          : row.metric === 'minutes'
            ? (session.actual_duration_minutes ?? 0)
            : 1),
      0,
    );
}
function score(world: World, row: Challenge, participant: Participant): number | null {
  if (participant.status !== 'accepted') return null;
  if (participant.user_id !== world.user_id) return participant.pct;
  if (row.format === 'bingo') return participant.bingo_cells.length * 20;
  if (row.format === 'crossed_caps') return participant.pct ?? 0;
  if (!participant.target_value) return 0;
  const raw = Math.round((actual(world, row) / participant.target_value) * 100);
  const cap =
    row.format === 'week_contract'
      ? 100
      : row.format === 'team_vs_team' || row.mode === 'duel'
        ? 115
        : 110;
  return Math.min(cap, raw);
}
const mean = (values: Array<number | null>): number => {
  const known = values.filter((value) => value !== null);
  return known.length ? Math.round(known.reduce((a, b) => a + b, 0) / known.length) : 0;
};

function newParticipant(userId: string, patch: Partial<Participant> = {}): Participant {
  return {
    user_id: userId,
    status: 'accepted',
    team: null,
    goal_label: null,
    target_value: null,
    pct: null,
    bingo_cells: [],
    ...patch,
  };
}

function communityDetail(world: World, row: Challenge) {
  const accepted = row.participants.filter((participant) => participant.status === 'accepted');
  const sessions = (participant: Participant) =>
    participant.user_id === world.user_id ? actual(world, row) : (participant.pct ?? 0);
  const total = row.others_sessions + accepted.reduce((sum, item) => sum + sessions(item), 0);
  const target = row.target_sessions ?? 1;
  return {
    id: row.id,
    format: row.format,
    title: row.title,
    starts_on: row.starts_on,
    ends_on: row.ends_on,
    target_sessions: target,
    total_sessions: total,
    collective_pct: Math.min(110, Math.round((total * 100) / target)),
    participants_count: row.others_count + accepted.length,
    joined: mine(world, row)?.status === 'accepted',
    friends: accepted
      .filter((item) => item.user_id === world.user_id || isFriend(world, item.user_id))
      .map((item) => ({
        user_id: item.user_id,
        display: nameOf(world, item.user_id),
        is_me: item.user_id === world.user_id,
        sessions: sessions(item),
      })),
  };
}

function friendshipView(world: World, row: Person) {
  const incoming = row.direction === 'incoming';
  return {
    id: row.friendship_id,
    requester_user_id: incoming ? row.user_id : world.user_id,
    addressee_user_id: incoming ? world.user_id : row.user_id,
    status: row.status,
  };
}

const newInviteToken = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');

export const socialHandlers: Record<string, Handler> = {
  get_circle_relationships: (world) =>
    world.people.map((person) => ({
      friendship_id: person.friendship_id,
      other_user_id: person.user_id,
      display_name: person.display_name,
      social_handle: person.social_handle,
      relationship_status: person.status,
      request_direction: person.direction,
      is_close_friend: person.close,
      can_request_support: person.status === 'accepted' && person.support,
      updated_at: world.profile?.created_at ?? nowIso(),
    })),
  get_my_blocked_users: (world) => world.blocked,
  get_social_profile_summary: (world, args) => {
    const person = friend(world, args.p_owner_user_id);
    return [
      {
        user_id: person.user_id,
        display_name: person.display_name,
        relationship_status: person.status,
        is_close_friend: person.close,
        goal_text: person.goal,
      },
    ];
  },
  get_social_recent_activity: (world) =>
    world.friends_activity
      .filter((row) => isFriend(world, row.owner))
      .map(({ owner, ...row }) => ({
        ...row,
        owner_user_id: owner,
        owner_display_name: nameOf(world, owner),
        feeling_score: null,
        was_cancelled: false,
        reason_labels: [],
      })),
  get_social_planned_sessions: (world) =>
    world.friends_planned
      .filter((row) => isFriend(world, row.owner))
      .map(({ owner, ...row }) => ({
        ...row,
        owner_user_id: owner,
        owner_display_name: nameOf(world, owner),
        planned_week_start: null,
      })),
  request_friendship_by_handle: (world, args) => {
    const handle = text(args.p_social_handle).replace(/^@/, '').toLowerCase();
    if (!handle || handle === world.profile?.social_handle) throw missing('profile');
    const known = world.people.find((person) => person.social_handle === handle);
    if (known) return friendshipView(world, known);
    const person: Person = {
      user_id: newId(),
      friendship_id: newId(),
      display_name: handle.charAt(0).toUpperCase() + handle.slice(1),
      social_handle: handle,
      status: 'pending',
      direction: 'outgoing',
      close: false,
      support: false,
      goal: null,
    };
    world.people.push(person);
    return friendshipView(world, person);
  },
  get_my_name_search: (world) => world.name_search === true,
  set_my_name_search: (world, args) => {
    world.name_search = args.p_accepted === true;
    return world.name_search;
  },
  find_people: (world, args) => {
    const plain = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const words = plain(textOrNull(args.p_query) ?? '')
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
    const relationOf = (person: Person | undefined) =>
      !person
        ? 'none'
        : person.status === 'accepted'
          ? 'friend'
          : person.direction === 'incoming'
            ? 'received'
            : 'sent';
    const known = world.people.map((person) => ({
      user_id: person.user_id,
      display_name: person.display_name,
      image_webp: null,
      mutual_friends: 0,
      relation: relationOf(person),
    }));
    const lucas = {
      ...FINDABLE,
      relation: relationOf(world.people.find((row) => row.user_id === FINDABLE.user_id)),
    };
    const all = [lucas, ...known.filter((row) => row.user_id !== FINDABLE.user_id)];
    if (textOrNull(args.p_query) === null)
      return all.filter((row) => row.mutual_friends > 0 && row.relation === 'none');
    if (words.join('').length < 2) return [];
    return all.filter((row) =>
      words.every((word) =>
        plain(row.display_name)
          .split(/[^a-z0-9]+/)
          .some((part) => part.startsWith(word)),
      ),
    );
  },
  request_friendship_found: (world, args) => {
    if (args.p_user_id !== FINDABLE.user_id) throw missing('profile');
    const known = world.people.find((person) => person.user_id === FINDABLE.user_id);
    if (known) return friendshipView(world, known);
    const person: Person = {
      user_id: FINDABLE.user_id,
      friendship_id: newId(),
      display_name: FINDABLE.display_name,
      social_handle: 'lucas',
      status: 'pending',
      direction: 'outgoing',
      close: false,
      support: false,
      goal: null,
    };
    world.people.push(person);
    return friendshipView(world, person);
  },
  respond_friendship: (world, args) => {
    const person = world.people.find((row) => row.friendship_id === args.p_friendship_id);
    if (!person) throw missing('friendship');
    if (args.p_accept) {
      person.status = 'accepted';
      person.direction = 'none';
    } else world.people = world.people.filter((row) => row !== person);
    return { ...friendshipView(world, person), status: args.p_accept ? 'accepted' : 'declined' };
  },
  remove_friendship: (world, args) => {
    const person = world.people.find((row) => row.friendship_id === args.p_friendship_id);
    if (!person) throw missing('friendship');
    world.people = world.people.filter((row) => row !== person);
    return { ...friendshipView(world, person), status: 'removed' };
  },
  set_close_friend: (world, args) => {
    const person = friend(world, args.p_friend_user_id);
    if (!args.p_enabled) {
      person.close = false;
      person.close_request = null;
    } else if (person.close || person.close_request === 'incoming') {
      person.close = true;
      person.close_request = null;
    } else person.close_request = 'outgoing';
    person.support = person.close;
    return person.close;
  },
  get_close_friend_requests: (world) =>
    world.people
      .filter((person) => person.status === 'accepted' && person.close_request)
      .map((person) => ({
        other_user_id: person.user_id,
        direction: person.close_request,
        created_at: nowIso(),
      })),
  block_user: (world, args) => {
    const person = friend(world, args.p_target_user_id);
    world.people = world.people.filter((row) => row !== person);
    world.blocked.unshift({
      blocked_user_id: person.user_id,
      display_name: person.display_name,
      blocked_at: nowIso(),
    });
    return true;
  },
  unblock_user: (world, args) => {
    world.blocked = world.blocked.filter((row) => row.blocked_user_id !== args.p_target_user_id);
    return true;
  },
  create_friend_invite: (world, args) => {
    const invite = {
      id: newId(),
      token: newInviteToken(),
      expires_at: new Date(
        Date.now() + Number(args.p_expires_hours ?? 168) * 3_600_000,
      ).toISOString(),
      created_at: nowIso(),
    };
    world.invites.unshift(invite);
    return [{ token: invite.token, expires_at: invite.expires_at }];
  },
  get_active_friend_invites: (world) =>
    world.invites.map(({ id, expires_at, created_at }) => ({
      id,
      expires_at,
      created_at,
      used_count: 0,
      max_uses: 1,
    })),
  revoke_friend_invite: (world, args) => {
    world.invites = world.invites.filter((row) => row.id !== args.p_invite_id);
    return true;
  },
  accept_friend_invite: () => {
    throw invalid('invite_unavailable');
  },
  // Aucun e-mail ne part de la démo : la demande est acceptée, puis oubliée.
  queue_circle_invite_email: () => ({ queued: true }),

  create_support_request_idempotent: (world, args) => {
    const requestId = text(args.p_client_request_id);
    const known = world.support_sent.find((row) => row.client_request_id === requestId);
    const row = known ?? {
      id: newId(),
      client_request_id: requestId,
      created_at: nowIso(),
      closed_at: null,
      recipients: list(args.p_recipient_user_ids).length,
      responded: 0,
    };
    if (!known) world.support_sent.unshift(row);
    return {
      id: row.id,
      requester_user_id: world.user_id,
      created_at: row.created_at,
      closed_at: row.closed_at,
      client_request_id: requestId,
    };
  },
  close_support_request: (world, args) => {
    const row = world.support_sent.find((item) => item.id === args.p_support_request_id);
    if (!row) throw missing('support_request');
    row.closed_at ??= nowIso();
    return {
      id: row.id,
      requester_user_id: world.user_id,
      created_at: row.created_at,
      closed_at: row.closed_at,
    };
  },
  get_my_sent_support_requests: (world) =>
    world.support_sent.map((row) => ({
      support_request_id: row.id,
      created_at: row.created_at,
      closed_at: row.closed_at,
      recipient_count: row.recipients,
      responded_count: row.responded,
    })),
  get_support_request_inbox: (world) =>
    world.support_inbox
      .filter((row) => isFriend(world, row.requester))
      .map(({ requester, ...row }) => ({
        ...row,
        requester_user_id: requester,
        requester_display_name: nameOf(world, requester),
      })),
  set_my_profile_photo: (world, args) => {
    world.my_photo = textOrNull(args.p_image_webp);
    return world.my_photo !== null;
  },
  get_circle_photos: (world) =>
    world.my_photo ? [{ user_id: world.user_id, image_webp: world.my_photo }] : [],
  get_home_circle: (world, args) => {
    const since = textOrNull(args.p_since) ?? new Date(Date.now() - 86_400_000).toISOString();
    const mine = new Set(
      world.posts.filter((row) => row.author === world.user_id).map((row) => row.id),
    );
    const close = world.people.filter((person) => person.close);
    return {
      support: world.support_inbox
        .filter((row) => !row.responded_at && !row.closed_at && isFriend(world, row.requester))
        .map((row) => ({ id: row.support_request_id, name: nameOf(world, row.requester) })),
      words: [],
      active: close.flatMap((person) => {
        const row = world.friends_activity.find((item) => item.owner === person.user_id);
        return row
          ? [
              {
                user_id: person.user_id,
                name: person.display_name,
                activity_label: row.activity_label,
              },
            ]
          : [];
      }),
      cancelled_outings: [],
      new_comments: world.comments.filter(
        (row) => mine.has(row.post_id) && row.author !== world.user_id && row.created_at > since,
      ).length,
      new_reactions: 0,
      requests: world.people.filter(
        (person) =>
          (person.status === 'pending' && person.direction === 'incoming') ||
          person.close_request === 'incoming',
      ).length,
    };
  },
  respond_support_request: (world, args) => {
    const row = world.support_inbox.find(
      (item) => item.support_request_id === args.p_support_request_id,
    );
    if (!row) throw missing('support_request');
    row.response_reaction_key = text(args.p_reaction_key);
    row.responded_at = nowIso();
    return {
      support_request_id: row.support_request_id,
      recipient_user_id: world.user_id,
      response_reaction_key: row.response_reaction_key,
      responded_at: row.responded_at,
    };
  },
  send_encouragement_idempotent: (world, args) => {
    const id = text(args.p_client_request_id);
    if (!world.encouragements_sent.includes(id)) world.encouragements_sent.push(id);
    return {
      id,
      sender_user_id: world.user_id,
      recipient_user_id: args.p_recipient_user_id,
      reaction_key: args.p_reaction_key,
      session_id: args.p_session_id ?? null,
      created_at: nowIso(),
    };
  },
  get_encouragement_inbox: (world) =>
    world.encouragements
      .filter((row) => isFriend(world, row.sender))
      .map((row) => ({
        encouragement_id: row.id,
        sender_user_id: row.sender,
        sender_display_name: nameOf(world, row.sender),
        session_id: null,
        reaction_key: row.reaction_key,
        created_at: row.created_at,
        read_at: null,
      })),

  get_feed: (world, args) => {
    const before = textOrNull(args.p_before);
    return visiblePosts(world)
      .filter((row) => !before || row.created_at < before)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, Number(args.p_limit ?? 15))
      .map((row) => ({
        id: row.id,
        author_user_id: row.author,
        author_display: nameOf(world, row.author),
        is_mine: row.author === world.user_id,
        body: row.body,
        visibility: row.author === world.user_id ? row.visibility : null,
        photo_path: row.photo_path,
        created_at: row.created_at,
        edited_at: row.edited_at,
        comment_count: world.comments.filter((comment) => comment.post_id === row.id).length,
        reactions: row.my_reaction
          ? {
              ...row.reactions,
              [row.my_reaction]: (row.reactions?.[row.my_reaction] ?? 0) + 1,
            }
          : (row.reactions ?? {}),
        my_reaction: row.my_reaction ?? null,
      }));
  },
  create_post: (world, args) => {
    const row: Post = {
      id: newId(),
      author: world.user_id,
      body: text(args.p_body),
      visibility: (textOrNull(args.p_visibility) ?? 'friends') as Post['visibility'],
      photo_path: textOrNull(args.p_photo_path),
      created_at: nowIso(),
      edited_at: null,
    };
    world.posts.push(row);
    return row.id;
  },
  update_post: (world, args) => {
    const row = ownPost(world, args.p_post_id);
    if (typeof args.p_body === 'string' && text(args.p_body) !== row.body) {
      row.body = text(args.p_body);
      row.edited_at = nowIso();
    }
    if (args.p_visibility) row.visibility = text(args.p_visibility) as Post['visibility'];
    return true;
  },
  react_to_post: (world, args) => {
    const row = post(world, args.p_post_id);
    if (row.author === world.user_id) throw invalid('cannot_react_to_own_post');
    row.my_reaction = textOrNull(args.p_reaction_key);
    return row.my_reaction;
  },
  delete_post: (world, args) => {
    const row = ownPost(world, args.p_post_id);
    world.posts = world.posts.filter((item) => item !== row);
    world.comments = world.comments.filter((comment) => comment.post_id !== row.id);
    return row.photo_path;
  },
  set_post_photo: (world, args) => {
    const row = ownPost(world, args.p_post_id);
    const previous = row.photo_path;
    row.photo_path = text(args.p_photo_path);
    return previous;
  },
  remove_post_photo: (world, args) => {
    const row = ownPost(world, args.p_post_id);
    const previous = row.photo_path;
    row.photo_path = null;
    return previous;
  },
  get_post_comments: (world, args) => {
    const parent = post(world, args.p_post_id);
    return world.comments
      .filter((row) => row.post_id === parent.id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((row) => ({
        id: row.id,
        author_user_id:
          row.author === world.user_id || isFriend(world, row.author) ? row.author : null,
        author_display: nameOf(world, row.author),
        is_mine: row.author === world.user_id,
        is_post_author: row.author === parent.author,
        private_to_post_author: row.private_to_post_author,
        body: row.body,
        created_at: row.created_at,
        edited_at: row.edited_at,
      }));
  },
  create_comment: (world, args) => {
    const id = newId();
    world.comments.push({
      id,
      post_id: post(world, args.p_post_id).id,
      author: world.user_id,
      private_to_post_author: args.p_private_to_post_author === true,
      body: text(args.p_body),
      created_at: nowIso(),
      edited_at: null,
    });
    return id;
  },
  update_comment: (world, args) => {
    const row = world.comments.find((item) => item.id === args.p_comment_id);
    if (!row) throw missing('comment');
    row.body = text(args.p_body);
    row.edited_at = nowIso();
    return true;
  },
  delete_comment: (world, args) => {
    world.comments = world.comments.filter((row) => row.id !== args.p_comment_id);
    return true;
  },
  set_comment_mode: (world, args) => {
    world.comment_mode = text(args.p_mode) as World['comment_mode'];
    return world.comment_mode;
  },

  search_communes: (_world, args) => {
    const normalize = (value: string) =>
      value
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .replace(/œ/g, 'oe')
        .replace(/[-']/g, ' ')
        .toLowerCase()
        .trim();
    const query = normalize(text(args.p_query));
    if (query.length < 2) return [];
    return communes
      .filter((row) => {
        const name = normalize(row.name);
        return name.startsWith(query) || name.includes(` ${query}`);
      })
      .sort((a, b) => b.population - a.population)
      .slice(0, Number(args.p_limit ?? 10))
      .map(({ id, name, department, population }) => ({ id, name, department, population }));
  },
  search_outings: (world, args) => {
    const from = communes.find((row) => row.id === args.p_commune_id);
    if (!from) throw missing('commune');
    return world.outings
      .filter((row) => !row.cancelled)
      .map((row) => {
        const place = communes.find((item) => item.id === row.commune_id)!;
        const sport = activityOf(world, row.activity_type_id);
        return {
          id: row.id,
          title: row.title,
          commune_id: place.id,
          commune_name: place.name,
          distance_km: distanceKm(from, place),
          weekday: row.weekday,
          start_time: row.start_time.slice(0, 5),
          activity_key: sport?.canonical_key ?? null,
          activity_label: sport?.label ?? 'Activité',
          duration_minutes: row.duration_minutes,
          route_km: row.route_km,
          is_public: row.is_public,
          organizer_display: nameOf(world, row.organizer),
          is_mine: row.organizer === world.user_id,
          participants_count: row.others + (row.joined ? 1 : 0),
          joined: row.joined,
        };
      })
      .filter((row) => row.distance_km <= Number(args.p_radius_km))
      .sort((a, b) => a.distance_km - b.distance_km || a.weekday - b.weekday);
  },
  create_outing: (world, args) => {
    const row: Outing = {
      id: newId(),
      title: text(args.p_title),
      commune_id: text(args.p_commune_id),
      weekday: Number(args.p_weekday),
      start_time: clock(args.p_start_time) ?? '18:30:00',
      activity_type_id: text(args.p_activity_type_id),
      duration_minutes: Number(args.p_duration_minutes),
      route_km: numberOrNull(args.p_distance_km),
      is_public: args.p_is_public === true,
      organizer: world.user_id,
      others: 0,
      joined: true,
      cancelled: false,
    };
    world.outings.push(row);
    planOuting(world, row);
    return row.id;
  },
  join_outing: (world, args) => {
    const row = outing(world, args.p_outing_id);
    row.joined = true;
    return planOuting(world, row);
  },
  leave_outing: (world, args) => {
    const row = outing(world, args.p_outing_id);
    if (args.p_keep_slot !== true) unplanOuting(world, row);
    row.joined = false;
    return true;
  },
  cancel_outing: (world, args) => {
    const row = outing(world, args.p_outing_id);
    unplanOuting(world, row);
    row.cancelled = true;
    return true;
  },

  list_my_challenges: (world) =>
    world.challenges
      .flatMap((row) => {
        const me = mine(world, row);
        if (!me || !active(me)) return [];
        return [
          {
            id: row.id,
            format: row.format,
            title: row.title,
            starts_on: row.starts_on,
            ends_on: row.ends_on,
            my_status: me.status,
            cancelled: row.cancelled_at !== null,
            my_pct: score(world, row, me),
          },
        ];
      })
      .sort((a, b) => b.ends_on.localeCompare(a.ends_on)),
  get_challenge: (world, args) => {
    const row = challenge(world, args.p_challenge_id);
    if (row.format === 'community') return communityDetail(world, row);
    const accepted = row.participants.filter((participant) => participant.status === 'accepted');
    const teams = [1, 2].flatMap((team) => {
      const members = accepted.filter((participant) => participant.team === team);
      return members.length
        ? [{ team, mean_pct: mean(members.map((item) => score(world, row, item))) }]
        : [];
    });
    return {
      id: row.id,
      format: row.format,
      title: row.title,
      starts_on: row.starts_on,
      ends_on: row.ends_on,
      metric: row.metric,
      mode: row.mode,
      is_creator: row.creator === world.user_id,
      cancelled: row.cancelled_at !== null,
      participants: row.participants.filter(active).map((item) => ({
        user_id: item.user_id,
        display: nameOf(world, item.user_id),
        is_me: item.user_id === world.user_id,
        status: item.status,
        team: item.team,
        goal_label: item.goal_label,
        pct: score(world, row, item),
      })),
      teams: row.format === 'team_vs_team' ? teams : null,
      average_pct:
        row.format === 'week_contract'
          ? mean(accepted.map((item) => score(world, row, item)))
          : null,
    };
  },
  create_challenge: (world, args) => {
    const format = text(args.p_format) as Challenge['format'];
    const row: Challenge = {
      id: newId(),
      creator: world.user_id,
      format,
      title: text(args.p_title),
      starts_on: textOrNull(args.p_starts_on) ?? today(),
      ends_on: textOrNull(args.p_ends_on) ?? today(),
      metric: (format === 'week_contract'
        ? 'sessions'
        : (textOrNull(args.p_metric) ?? 'sessions')) as Challenge['metric'],
      mode: (format === 'team_vs_team'
        ? 'duel'
        : (textOrNull(args.p_mode) ?? 'coop')) as Challenge['mode'],
      cancelled_at: null,
      target_sessions: null,
      others_sessions: 0,
      others_count: 0,
      participants: [
        newParticipant(world.user_id, {
          target_value: numberOrNull(args.p_target_value),
          goal_label: textOrNull(args.p_goal_label),
        }),
      ],
    };
    world.challenges.push(row);
    return row.id;
  },
  invite_to_challenge: (world, args) => {
    const row = challenge(world, args.p_challenge_id);
    const person = friend(world, args.p_user_id);
    const known = row.participants.find((item) => item.user_id === person.user_id);
    const team = numberOrNull(args.p_team);
    if (!known) row.participants.push(newParticipant(person.user_id, { status: 'invited', team }));
    else if (known.status !== 'accepted') Object.assign(known, { status: 'invited', team });
    return true;
  },
  respond_challenge: (world, args) => {
    const me = mine(world, challenge(world, args.p_challenge_id));
    if (me?.status !== 'invited') throw missing('invitation');
    me.status = args.p_accept ? 'accepted' : 'declined';
    if (args.p_accept) {
      me.target_value = numberOrNull(args.p_target_value);
      me.goal_label = textOrNull(args.p_goal_label);
    }
    return true;
  },
  // Équipe de la personne qui a créé le défi (migration 0140).
  choose_my_challenge_team: (world, args) => {
    const me = mine(world, challenge(world, args.p_challenge_id));
    if (!me) throw missing('challenge');
    me.team = Number(args.p_team);
    return true;
  },
  suggest_challenge_teams: (world, args) => {
    const row = ownTeams(world, args);
    const wish = text(args.p_affinity);
    const people = row.participants.filter(active);
    const cap = Math.ceil(people.length / 2);
    const known = people.flatMap((item) => (item.target_value === null ? [] : [item.target_value]));
    const load = (item: Participant) => item.target_value ?? (known.length ? mean(known) : 1);
    const teams: Record<1 | 2, Participant[]> = { 1: [], 2: [] };
    const total = (team: 1 | 2) => teams[team].reduce((sum, item) => sum + load(item), 0);
    let ours: 1 | 2 | null = null;
    const place = (item: Participant, team: 1 | 2) => {
      teams[team].push(item);
      if (item.user_id === world.user_id) ours = team;
    };
    for (const item of people) if (!teamIsOpen(row, item)) place(item, item.team === 2 ? 2 : 1);
    const close = (item: Participant) =>
      wish !== 'any' && world.people.some((who) => who.user_id === item.user_id && who.close);
    const rank = (item: Participant) => (item.user_id === world.user_id ? 2 : close(item) ? 1 : 0);
    return people
      .filter((item) => teamIsOpen(row, item))
      .sort((a, b) => rank(b) - rank(a) || load(b) - load(a))
      .map((item) => {
        const other = (team: 1 | 2): 1 | 2 => (team === 1 ? 2 : 1);
        let team: 1 | 2 =
          total(2) < total(1) || (total(2) === total(1) && teams[2].length < teams[1].length)
            ? 2
            : 1;
        if (ours && close(item)) team = wish === 'with' ? ours : other(ours);
        if (teams[team].length >= cap) team = other(team);
        place(item, team);
        return { user_id: item.user_id, team };
      });
  },
  apply_challenge_teams: (world, args) => {
    const row = ownTeams(world, args);
    const teams = list(args.p_teams).map(Number);
    const movable = list(args.p_user_ids).map((id) =>
      row.participants.find((item) => item.user_id === id && active(item) && teamIsOpen(row, item)),
    );
    if (movable.some((item) => !item)) throw missing('team');
    movable.forEach((item, index) => (item!.team = teams[index]!));
    return true;
  },
  join_community_challenge: (world, args) => {
    const row = challenge(world, args.p_challenge_id);
    const me = mine(world, row);
    if (me) me.status = 'accepted';
    else row.participants.push(newParticipant(world.user_id));
    return true;
  },
  leave_challenge: (world, args) => {
    const me = mine(world, challenge(world, args.p_challenge_id));
    if (!me || !active(me)) return false;
    me.status = 'left';
    return true;
  },
  set_challenge_cap_progress: (world, args) => {
    const me = mine(world, challenge(world, args.p_challenge_id));
    if (!me) throw missing('challenge');
    me.pct = Number(args.p_pct);
    return true;
  },
  set_bingo_cell: (world, args) => {
    const me = mine(world, challenge(world, args.p_challenge_id));
    if (!me) throw missing('challenge');
    const cell = Number(args.p_cell);
    const others = me.bingo_cells.filter((item) => item !== cell);
    me.bingo_cells = args.p_done ? [...others, cell].sort((a, b) => a - b) : others;
    return me.bingo_cells;
  },
  cancel_challenge: (world, args) => {
    challenge(world, args.p_challenge_id).cancelled_at ??= nowIso();
    return true;
  },
};
