import type { SessionResult } from '@myrte/domain';
import type {
  CommentMode,
  FriendGoal,
  GoalRow,
  PostVisibility,
  RoutineSlot,
  SessionDetailsInput,
} from '@myrte/database';
import type { ActivityType } from './catalog';
import { today } from './dates';

/** Personnes jouables dans la démo. « new_user » arrive sans compte, sur l'écran de bienvenue. */
export const DEMO_PERSONAS = ['axel', 'prisca', 'stephane', 'new_user'] as const;
export type DemoPersona = (typeof DEMO_PERSONAS)[number];

export type SessionRow = {
  id: string;
  user_id: string;
  activity_type_id: string;
  origin: 'planned' | 'spontaneous';
  planning_precision: 'datetime' | 'date' | 'week' | null;
  planned_date: string | null;
  planned_time: string | null;
  planned_moment: string | null;
  planned_week_start: string | null;
  planned_duration_minutes: number | null;
  planned_distance_meters: number | null;
  intention_note: string | null;
  current_planning_state: 'scheduled' | 'to_place' | 'none';
  result_status: SessionResult | null;
  actual_started_at: string | null;
  actual_duration_minutes: number | null;
  actual_distance_meters: number | null;
  actual_activity_type_id: string | null;
  result_recorded_at: string | null;
  created_at: string;
  updated_at: string;
  client_request_id: string | null;
  result_client_request_id: string | null;
  plan_b_description: string | null;
  used_plan_b: boolean;
  day_conditions: string[];
  counterfactual_saved: boolean;
  counterfactual_answer: string | null;
  company: 'solo' | 'duo' | 'group' | null;
};
/** Étiquettes et dénivelé (migration 0152). `from_routine` : repris d'un créneau, non modifié. */
export type DetailsRow = SessionDetailsInput & { from_routine: boolean };
export type ReasonRow = {
  session_id: string;
  reason_id: number;
  priority: 'primary' | 'secondary';
  free_text: string | null;
};
export type Move = {
  session_id: string;
  event_type: 'rescheduled' | 'moved_to_unscheduled' | 'scheduled_from_unscheduled';
};
export type Person = {
  user_id: string;
  friendship_id: string;
  display_name: string;
  social_handle: string;
  status: 'accepted' | 'pending';
  direction: 'incoming' | 'outgoing' | 'none';
  close: boolean;
  /** Demande d'ami proche en attente. */
  close_request?: 'incoming' | 'outgoing' | null;
  /** Accepte de recevoir une demande de coup de mou. */
  support: boolean;
  goal: string | null;
  /** Objectifs que cette personne montre. */
  goals?: FriendGoal[];
};
export type Post = {
  id: string;
  author: string;
  body: string;
  visibility: PostVisibility;
  photo_path: string | null;
  created_at: string;
  edited_at: string | null;
  /** Réactions des autres ; la mienne est à part. */
  reactions?: Record<string, number>;
  my_reaction?: string | null;
};
export type Comment = {
  id: string;
  post_id: string;
  author: string;
  private_to_post_author: boolean;
  body: string;
  created_at: string;
  edited_at: string | null;
};
export type Outing = {
  id: string;
  title: string;
  commune_id: string;
  weekday: number;
  start_time: string;
  activity_type_id: string;
  duration_minutes: number;
  route_km: number | null;
  is_public: boolean;
  organizer: string;
  others: number;
  slot_id?: string | null;
  joined: boolean;
  cancelled: boolean;
};
export type Participant = {
  user_id: string;
  status: 'invited' | 'accepted' | 'declined' | 'left';
  team: number | null;
  goal_label: string | null;
  target_value: number | null;
  /** Avancement fictif des autres ; celui de la personne connectée est calculé sur ses séances. */
  pct: number | null;
  bingo_cells: number[];
};
export type Challenge = {
  id: string;
  creator: string | null;
  format:
    'relative_effort' | 'week_contract' | 'bingo' | 'crossed_caps' | 'team_vs_team' | 'community';
  title: string;
  starts_on: string;
  ends_on: string;
  metric: 'km' | 'minutes' | 'sessions';
  mode: 'coop' | 'duel';
  cancelled_at: string | null;
  target_sessions: number | null;
  /** Défi communautaire : séances et participants hors du cercle, jamais nommés. */
  others_sessions: number;
  others_count: number;
  participants: Participant[];
};
export type Trend = {
  id: string;
  user_id: string;
  trend_type: string;
  title: string;
  statement: string;
  numerator: number | null;
  denominator: number | null;
  status: string;
  generated_at: string;
  reason_id: number;
};
export type Milestone = { milestone: string; kind: string; submitted_at: string };

/** Tout ce que la vraie base garderait pour la personne connectée, en mémoire. */
export type World = {
  persona: DemoPersona;
  /** Jour de fabrication : les dates sont relatives, un monde d'hier est refait. */
  seeded_on: string;
  user_id: string;
  email: string;
  registered: boolean;
  signed_in: boolean;
  profile: {
    user_id: string;
    display_name: string;
    social_handle: string | null;
    timezone: string;
    review_day_of_week: number | null;
    review_time_local: string | null;
    onboarding_completed_at: string;
    created_at: string;
  } | null;
  practice: {
    user_id: string;
    current_situation: string;
    why_text: string | null;
    goal_text: string | null;
    realistic_min_sessions_per_week: number;
    normal_sessions_per_week: number;
  } | null;
  practice_changes: Array<{
    id: string;
    user_id: string;
    field_name: string;
    old_value: unknown;
    new_value: unknown;
    source: string;
    changed_at: string;
  }>;
  activities: ActivityType[];
  preferences: Array<{ activity_type_id: string; sort_order: number }>;
  sessions: SessionRow[];
  feelings: Record<string, number>;
  reasons: ReasonRow[];
  adaptations: Record<string, { labels: string[]; other_text: string | null }>;
  moves: Move[];
  reviews: Array<{
    id: string;
    user_id: string;
    week_start: string;
    helped_or_complicated_text: string | null;
    wants_change: 'yes' | 'no' | 'unsure';
    last_client_request_id: string;
    created_at: string;
    updated_at: string;
  }>;
  goals: GoalRow[];
  routine: RoutineSlot[];
  /** Semaines déjà remplies : une séance retirée n'est pas refaite. */
  routine_weeks: Array<{
    slot_id: string;
    week_start: string;
    session_id: string | null;
    session_updated_at: string | null;
  }>;
  week_choices: Array<{ week_start: string; paused: boolean; target_count: number | null }>;
  trends: Trend[];
  people: Person[];
  blocked: Array<{ blocked_user_id: string; display_name: string; blocked_at: string }>;
  friends_activity: Array<{
    owner: string;
    session_id: string;
    activity_label: string;
    result_status: NonNullable<SessionRow['result_status']>;
    duration_minutes: number | null;
    distance_meters: number | null;
    was_moved: boolean;
  }>;
  friends_planned: Array<{
    owner: string;
    session_id: string;
    activity_label: string;
    planned_date: string;
    planned_time: string | null;
  }>;
  support_inbox: Array<{
    support_request_id: string;
    requester: string;
    created_at: string;
    closed_at: string | null;
    response_reaction_key: string | null;
    responded_at: string | null;
  }>;
  support_sent: Array<{
    id: string;
    client_request_id: string;
    created_at: string;
    closed_at: string | null;
    recipients: number;
    responded: number;
  }>;
  encouragements: Array<{ id: string; sender: string; reaction_key: string; created_at: string }>;
  encouragements_sent: string[];
  session_details: Record<string, DetailsRow>;
  /** Qui voit une séance précise ; absent = réglages généraux. */
  session_visibility: Record<string, 'private' | 'close_friends' | 'friends'>;
  slot_details: Record<string, Omit<DetailsRow, 'from_routine'>>;
  invites: Array<{ id: string; token: string; expires_at: string; created_at: string }>;
  posts: Post[];
  comments: Comment[];
  comment_mode: CommentMode;
  photos: Record<string, string>;
  my_photo?: string | null;
  name_search?: boolean;
  outings: Outing[];
  challenges: Challenge[];
  sharing: Array<{ audience: string; permission_key: string; allowed: boolean }>;
  person_sharing: Record<string, Record<string, boolean>>;
  session_sharing: Array<{
    session_id: string;
    viewer_user_id: string;
    permission_key: string;
    allowed: boolean;
    updated_at: string;
  }>;
  notifications: Record<string, boolean>;
  quiet_hours: { start: string | null; end: string | null };
  person_notifications: Record<string, Record<string, boolean>>;
  tags: Array<{ id: string; label: string; tone: string; created_at: string }>;
  feedback: Array<{
    id: string;
    kind: string;
    route_path: string;
    category: string;
    severity: string;
    summary: string;
    status: string;
    created_at: string;
  }>;
  body: {
    consent: { notice_version: string; granted_at: string } | null;
    entries: Array<{ metric: 'weight_kg'; recorded_on: string; value: number }>;
  };
  study: {
    participant: {
      participant_code: string;
      enrolled_at: string;
      withdrawn_at: string | null;
      choice: string | null;
      choice_at: string | null;
    } | null;
    completed: Milestone[];
    deferred: string[];
    /** Questionnaire à montrer maintenant ; choisi à la main depuis la barre de la maquette. */
    due: { milestone: string; kind: string; study_day: number } | null;
  };
};

const storageKey = (persona: DemoPersona) => `world.v1.${persona}`;

export function saveWorld(world: World): void {
  try {
    localStorage.setItem(storageKey(world.persona), JSON.stringify(world));
  } catch {
    // Stockage plein ou refusé : la démo continue en mémoire, sans survivre au rechargement.
  }
}

/** Le parcours d'un nouveau compte est gardé ; les autres mondes sont refaits chaque jour. */
export function loadWorld(persona: DemoPersona): World | null {
  try {
    const raw = localStorage.getItem(storageKey(persona));
    if (!raw) return null;
    const world = JSON.parse(raw) as World;
    // Un parcours commencé avant l'arrivée des étiquettes n'a pas encore ces deux champs.
    world.session_details ??= {};
    world.slot_details ??= {};
    world.session_visibility ??= {};
    return persona === 'new_user' || world.seeded_on === today() ? world : null;
  } catch {
    return null;
  }
}
