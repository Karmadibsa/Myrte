/**
 * Données fictives de la démo (cahier des charges, §15.2 « Le Cercle d'Axel »).
 * Prénoms seuls, chiffres inventés, aucune donnée de santé réelle. Les dates partent d'aujourd'hui :
 * la personne est toujours dans sa quatrième semaine, avec une séance prévue ce soir.
 */
import type { GoalRow } from '@myrte/database';
import { activityId, demoId, reasonId, systemActivities } from './catalog';
import { addDays, isoWeekday, monday, parisInstant, today } from './dates';
import type {
  Challenge,
  DemoPersona,
  Move,
  Participant,
  Person,
  Post,
  SessionRow,
  World,
} from './world';

const PEOPLE = {
  axel: 'Axel',
  prisca: 'Prisca',
  stephane: 'Stéphane',
  marie: 'Marie',
  william: 'William',
  samuel: 'Samuel',
  vincent: 'Vincent',
  gerome: 'Gérôme',
  matis: 'Matis',
  florian: 'Florian',
  oceane: 'Océane',
  mathieu: 'Mathieu',
  maellia: 'Maëllia',
  thomas: 'Thomas',
  maxime: 'Maxime',
} as const;
type Name = keyof typeof PEOPLE;
const NAMES = Object.keys(PEOPLE) as Name[];
export const personId = (name: Name): string => demoId(2, NAMES.indexOf(name) + 1);

type Outcome =
  | 'fait'
  | 'plan_b'
  | 'adapte'
  | 'deplace_fait'
  | 'plus'
  | 'repos'
  | 'annule'
  | 'a_noter'
  | 'a_venir'
  | 'deplace_a_venir'
  | 'spontanee';
type Entry = {
  /** Jour compté depuis aujourd'hui : -1 = hier. */
  day: number;
  time?: string;
  sport: string;
  minutes: number;
  km?: number;
  note?: string;
  planB?: string;
  outcome: Outcome;
  feeling?: number;
  why?: string;
  conditions?: string[];
  company?: SessionRow['company'];
};

type Goal = {
  category: GoalRow['category'];
  title: string;
  unit?: string;
  target: number;
  /** Relevés à J0, J14 et cette semaine. */
  values: number[];
  period?: GoalRow['flexible_period'];
};

type Profile = {
  why: string;
  goal: string;
  min: number;
  normal: number;
  situation: string;
  sports: string[];
  close: Name[];
  goals: Goal[];
  /** Semaine type : rangs des jours dans la semaine, sport, durée, distance, Plan B. */
  slots: Array<Omit<Entry, 'day' | 'outcome'>>;
};

const PROFILES: Record<Exclude<DemoPersona, 'new_user'>, Profile> = {
  axel: {
    why: 'Garder de l’énergie et ne plus tout arrêter après une semaine chargée.',
    goal: 'Courir 10 km sans être à bout de souffle.',
    min: 3,
    normal: 4,
    situation: 'irregular',
    sports: ['running', 'strength', 'walking_hiking'],
    close: ['prisca', 'stephane'],
    goals: [
      {
        category: 'regularity',
        title: 'Tenir 4 séances par semaine',
        unit: 'séances',
        target: 4,
        values: [2, 3, 3],
      },
      {
        category: 'sport_cap',
        title: 'Passer 3 tractions strictes',
        unit: 'tractions',
        target: 3,
        values: [0, 1, 2],
        period: 'three_months',
      },
      {
        category: 'sport_cap',
        title: 'Courir 10 km en aisance respiratoire',
        unit: 'km',
        target: 10,
        values: [5, 7, 8],
        period: 'three_months',
      },
      {
        category: 'wellbeing',
        title: 'Monter 3 étages sans être essoufflé',
        target: 8,
        values: [4, 6, 7],
      },
    ],
    slots: [
      {
        sport: 'running',
        time: '18:30',
        minutes: 45,
        km: 7,
        note: 'Allure à laquelle je peux parler',
        planB: 'Footing de 25 min près de chez moi',
      },
      {
        sport: 'strength',
        time: '19:00',
        minutes: 40,
        note: 'Tractions et gainage',
        planB: '15 min de gainage à la maison',
      },
      { sport: 'running', time: '18:30', minutes: 35, km: 5, planB: 'Marche rapide de 20 min' },
      { sport: 'walking_hiking', time: '10:00', minutes: 75, km: 6, note: 'Forêt de Mondon' },
    ],
  },
  prisca: {
    why: 'Décompresser après le travail, sans me mettre la pression.',
    goal: 'Finir ma boucle de 6 km avec le sourire.',
    min: 2,
    normal: 3,
    situation: 'restarting',
    sports: ['running', 'mobility_yoga', 'walking_hiking'],
    close: ['axel', 'oceane'],
    goals: [
      {
        category: 'regularity',
        title: 'Tenir 2 à 3 séances par semaine',
        unit: 'séances',
        target: 3,
        values: [1, 2, 2],
      },
      {
        category: 'sport_cap',
        title: 'Finir ma boucle de 6 km',
        unit: 'km',
        target: 6,
        values: [3, 4, 5],
        period: 'three_months',
      },
      {
        category: 'wellbeing',
        title: 'Rentrer du travail avec encore de l’énergie',
        target: 8,
        values: [3, 5, 6],
      },
    ],
    slots: [
      {
        sport: 'running',
        time: '18:30',
        minutes: 40,
        km: 5,
        note: 'Avec le groupe si possible',
        planB: 'Marche de 20 min au canal',
      },
      {
        sport: 'mobility_yoga',
        time: '20:00',
        minutes: 30,
        planB: '10 min d’étirements avant de dormir',
      },
      { sport: 'walking_hiking', time: '11:00', minutes: 60, km: 5 },
    ],
  },
  stephane: {
    why: 'Tenir malgré des réunions qui débordent.',
    goal: 'Garder deux séances par semaine, même en période chargée.',
    min: 1,
    normal: 2,
    situation: 'irregular',
    sports: ['running', 'strength'],
    close: ['axel'],
    goals: [
      {
        category: 'regularity',
        title: 'Garder 2 séances par semaine',
        unit: 'séances',
        target: 2,
        values: [1, 1, 2],
      },
      {
        category: 'wellbeing',
        title: 'Finir ma journée avec encore de l’énergie',
        target: 8,
        values: [4, 5, 6],
      },
    ],
    slots: [
      {
        sport: 'running',
        time: '18:30',
        minutes: 40,
        km: 6,
        planB: 'Footing de 25 min à la pause de midi',
      },
      {
        sport: 'strength',
        time: '19:30',
        minutes: 30,
        note: 'Séance complète à la maison',
        planB: '10 min de gainage',
      },
    ],
  },
};

/** Jours de séance d'une semaine type, choisis pour qu'aujourd'hui en fasse toujours partie. */
function weekDays(count: number): number[] {
  const now = isoWeekday(today()) - 1;
  const step = count >= 4 ? 2 : 3;
  const days = new Set([now]);
  for (let day = (now + step) % 7; days.size < count; day = (day + step) % 7) days.add(day);
  return [...days].sort((a, b) => a - b);
}

/** Ce qui est arrivé aux séances passées, de la plus ancienne à la plus récente. */
const STORY: Array<Pick<Entry, 'outcome' | 'feeling' | 'why' | 'conditions' | 'company'>> = [
  { outcome: 'fait', feeling: 2, company: 'solo' },
  { outcome: 'annule', why: 'schedule_time' },
  { outcome: 'plan_b', feeling: 1, conditions: ['late_work'], company: 'solo' },
  { outcome: 'fait', feeling: 4, company: 'group' },
  { outcome: 'adapte', feeling: 1, why: 'schedule_time', company: 'solo' },
  { outcome: 'plus', feeling: 3, company: 'solo' },
  { outcome: 'deplace_fait', feeling: 2, company: 'duo' },
  { outcome: 'plan_b', feeling: 2, conditions: ['weather'], company: 'solo' },
  { outcome: 'repos' },
  { outcome: 'adapte', feeling: 2, why: 'schedule_time', company: 'duo' },
  { outcome: 'fait', feeling: 4, company: 'solo' },
  { outcome: 'fait', feeling: 3, company: 'solo' },
  { outcome: 'plan_b', feeling: 3, conditions: ['fatigue'], company: 'duo' },
  { outcome: 'fait', feeling: 3, company: 'solo' },
  { outcome: 'fait', feeling: 4, company: 'solo' },
];

function entriesFor(profile: Profile): Entry[] {
  const now = today();
  const firstMonday = addDays(monday(now), -21);
  const days = weekDays(profile.normal);
  const todayIndex = days.indexOf(isoWeekday(now) - 1);
  const entries: Entry[] = [];
  let told = 0;
  for (let week = 0; week < 4; week += 1) {
    days.forEach((weekday, position) => {
      // La séance du jour est toujours la première de la semaine type : la course, avec son Plan B.
      const slot =
        profile.slots[(position - todayIndex + profile.slots.length) % profile.slots.length]!;
      const date = addDays(firstMonday, week * 7 + weekday);
      const day = Math.round((Date.parse(date) - Date.parse(now)) / 86_400_000);
      if (day >= 0) entries.push({ ...slot, day, outcome: 'a_venir' });
      else entries.push({ ...slot, day, ...STORY[told++ % STORY.length]! });
    });
  }
  // La semaine prochaine est déjà commencée, et la dernière séance passée attend encore sa réponse.
  days.slice(0, 2).forEach((weekday, position) => {
    const date = addDays(firstMonday, 28 + weekday);
    entries.push({
      ...profile.slots[position % profile.slots.length]!,
      day: Math.round((Date.parse(date) - Date.parse(now)) / 86_400_000),
      outcome: position === 0 ? 'a_venir' : 'deplace_a_venir',
    });
  });
  const lastPast = entries.filter((entry) => entry.day < 0).at(-1);
  if (lastPast) {
    lastPast.outcome = 'a_noter';
    delete lastPast.feeling;
    delete lastPast.why;
    delete lastPast.conditions;
    delete lastPast.company;
  }
  const dayTaken = new Set(entries.map((entry) => entry.day));
  const free = [-9, -10, -11, -12].find((day) => !dayTaken.has(day)) ?? -9;
  entries.push({
    day: free,
    time: '12:30',
    sport: 'walking_hiking',
    minutes: 30,
    km: 2,
    outcome: 'spontanee',
    feeling: 3,
    company: 'duo',
  });
  return entries;
}

function addSession(world: World, entry: Entry, index: number): void {
  const id = demoId(3, index + 1);
  const date = addDays(today(), entry.day);
  const time = entry.time ?? '18:30';
  const start = parisInstant(date, time);
  const created = parisInstant(addDays(monday(date), -1), '19:00');
  const done = !['annule', 'repos', 'a_noter', 'a_venir', 'deplace_a_venir'].includes(
    entry.outcome,
  );
  const recorded = new Date(
    Math.min(Date.parse(start) + (entry.minutes + 20) * 60_000, Date.now() - 3_600_000 * 2),
  ).toISOString();
  const spontaneous = entry.outcome === 'spontanee';
  const planB = entry.outcome === 'plan_b';
  const shorter = planB || entry.outcome === 'adapte';
  const minutes = shorter
    ? Math.max(15, Math.round((entry.minutes * 0.6) / 5) * 5)
    : entry.minutes + (entry.outcome === 'plus' ? 10 : 0);
  const meters = entry.km
    ? Math.round((entry.km * 1000 * (shorter ? 0.6 : entry.outcome === 'plus' ? 1.2 : 1)) / 100) *
      100
    : null;
  const resultStatus: SessionRow['result_status'] = !done
    ? entry.outcome === 'annule'
      ? 'cancelled'
      : entry.outcome === 'repos'
        ? 'rest_decision'
        : null
    : spontaneous
      ? 'completed_spontaneous'
      : shorter
        ? 'completed_adapted'
        : entry.outcome === 'plus'
          ? 'completed_plus'
          : 'completed_as_planned';
  world.sessions.push({
    id,
    user_id: world.user_id,
    activity_type_id: activityId(entry.sport),
    origin: spontaneous ? 'spontaneous' : 'planned',
    planning_precision: spontaneous ? null : 'datetime',
    planned_date: spontaneous ? null : date,
    planned_time: spontaneous ? null : `${time}:00`,
    planned_moment: null,
    planned_week_start: null,
    planned_duration_minutes: spontaneous ? null : entry.minutes,
    planned_distance_meters: spontaneous || !entry.km ? null : entry.km * 1000,
    intention_note: spontaneous ? null : (entry.note ?? null),
    current_planning_state: spontaneous ? 'none' : 'scheduled',
    result_status: resultStatus,
    actual_started_at: done ? start : null,
    actual_duration_minutes: done ? minutes : null,
    actual_distance_meters: done ? meters : null,
    actual_activity_type_id: done ? activityId(entry.sport) : null,
    result_recorded_at: resultStatus ? recorded : null,
    created_at: spontaneous ? recorded : created,
    updated_at: resultStatus ? recorded : created,
    client_request_id: null,
    result_client_request_id: null,
    plan_b_description: spontaneous ? null : (entry.planB ?? null),
    used_plan_b: planB,
    day_conditions: entry.conditions ?? [],
    counterfactual_saved: planB,
    counterfactual_answer: planB ? 'cancelled' : null,
    company: resultStatus && done ? (entry.company ?? null) : null,
  });
  if (entry.sport === 'walking_hiking' && entry.km && resultStatus !== null)
    world.session_details[id] = {
      label_keys: ['hike'],
      custom_tag_ids: [],
      elevation_gain_meters: entry.km * 20,
      elevation_loss_meters: null,
      from_routine: false,
    };
  if (done && entry.feeling !== undefined) world.feelings[id] = entry.feeling;
  if (entry.why && resultStatus)
    world.reasons.push({
      session_id: id,
      reason_id: reasonId(entry.why),
      priority: 'primary',
      free_text: null,
    });
  if (entry.outcome === 'adapte')
    world.adaptations[id] = {
      labels: ['Durée', 'Distance'].slice(0, meters ? 2 : 1),
      other_text: null,
    };
  if (entry.outcome === 'deplace_fait' || entry.outcome === 'deplace_a_venir')
    world.moves.push({ session_id: id, event_type: 'rescheduled' } satisfies Move);
}

function seedGoals(goals: Goal[]): GoalRow[] {
  const start = addDays(monday(today()), -21);
  const dates = [start, addDays(start, 13), addDays(today(), -1)];
  return goals.map((goal, index) => ({
    id: demoId(4, index + 1),
    category: goal.category,
    title: goal.title,
    unit: goal.unit ?? null,
    start_value: goal.values[0] ?? null,
    current_value: goal.values.at(-1) ?? null,
    target_value: goal.target,
    deadline_mode: goal.period ? 'flexible_period' : 'own_pace',
    flexible_period: goal.period ?? null,
    due_on: null,
    status: 'active',
    visibility: index === 2 ? 'friends' : 'private',
    created_at: parisInstant(start, '19:00'),
    entries: goal.values.map((value, rank) => ({ value, recorded_on: dates[rank]! })),
  }));
}

function seedPeople(me: Name, close: Name[]): Person[] {
  return NAMES.filter((name) => name !== me).map((name, index) => ({
    user_id: personId(name),
    friendship_id: demoId(5, index + 1),
    display_name: PEOPLE[name],
    social_handle: name,
    status: name === 'maxime' ? 'pending' : 'accepted',
    direction: name === 'maxime' ? 'incoming' : 'none',
    close: close.includes(name),
    // Une demande à accepter, pour voir comment on devient amis proches.
    close_request: name === 'marie' && !close.includes(name) ? 'incoming' : null,
    support: close.includes(name),
    goal: null,
    goals: close.includes(name)
      ? [
          {
            id: demoId(22, index + 1),
            category: 'sport_cap',
            title: 'Faire une sortie de 50 km à vélo',
            unit: 'km',
            current_value: 35,
            target_value: 50,
            status: 'active',
          },
        ]
      : [],
  }));
}

type PostSeed = {
  from: Name;
  hoursAgo: number;
  body: string;
  close?: boolean;
  replies?: Array<{ from: Name; body: string; secret?: boolean }>;
};
const POSTS: PostSeed[] = [
  {
    from: 'axel',
    hoursAgo: 2,
    body: 'Qui vient au Blablarun mercredi à 18 h 30, à Lunéville ? Allure discussion, 45 minutes. Tout le monde est bienvenu, même pour 25 minutes.',
    replies: [
      { from: 'prisca', body: 'Présente ! Parfait pour garder le rythme sans regarder le chrono.' },
      { from: 'thomas', body: 'Je regarde si je peux passer après le travail depuis Nancy.' },
      {
        from: 'prisca',
        body: 'Merci pour ton mot d’hier soir, ça m’a évité d’annuler.',
        secret: true,
      },
    ],
  },
  {
    from: 'prisca',
    hoursAgo: 21,
    body: 'Grosse fatigue en rentrant : 25 minutes au lieu de 40, et c’est très bien comme ça.',
    replies: [{ from: 'stephane', body: 'Le plus dur, c’est de partir. Bien joué !' }],
  },
  {
    from: 'stephane',
    hoursAgo: 46,
    body: 'Réunion décalée à 18 h 30, donc Plan B : 25 minutes autour du bureau à la pause de midi.',
  },
  {
    from: 'marie',
    hoursAgo: 70,
    body: 'Première piscine depuis l’été. 800 mètres sans chrono. Le plus dur était de pousser la porte du vestiaire.',
    replies: [{ from: 'oceane', body: 'C’est vraiment la porte. On y retourne ensemble mardi ?' }],
  },
  {
    from: 'oceane',
    hoursAgo: 93,
    close: true,
    body: 'Trois semaines sans bouger à cause du travail. Je reprends demain avec 20 minutes de marche rapide, pas plus.',
    replies: [{ from: 'prisca', body: 'Bien vu de commencer petit. Je t’accompagne si tu veux.' }],
  },
  {
    from: 'vincent',
    hoursAgo: 118,
    body: 'Sortie longue en forêt de Mondon : 12 km dans la brume, deux arrêts pour regarder.',
    replies: [
      { from: 'axel', body: 'Je prends la même boucle dimanche. Garde-moi un coin sans boue !' },
    ],
  },
  {
    from: 'maellia',
    hoursAgo: 140,
    body: 'Pluie battante : renforcement de 20 minutes dans le salon à la place de la course. La semaine tient.',
  },
  {
    from: 'mathieu',
    hoursAgo: 165,
    body: 'Cinq tractions strictes ce matin. Objectif fixé il y a un mois.',
  },
];

function seedFeed(world: World, close: Name[], me: Name): void {
  let comment = 0;
  POSTS.forEach((seed, index) => {
    if (seed.close && seed.from !== me && !close.includes(seed.from)) return;
    const at = Date.now() - seed.hoursAgo * 3_600_000;
    const post: Post = {
      id: demoId(6, index + 1),
      author: personId(seed.from),
      body: seed.body,
      visibility: seed.close ? 'close_friends' : 'friends',
      photo_path: null,
      created_at: new Date(at).toISOString(),
      edited_at: null,
      reactions: { motivating: (index % 3) + 1, ...(index % 2 ? { steady: 1 } : {}) },
    };
    world.posts.push(post);
    seed.replies?.forEach((reply, rank) => {
      comment += 1;
      // Une réponse privée n'est visible que de son auteur et de l'auteur de la publication.
      if (reply.secret && reply.from !== me && seed.from !== me) return;
      world.comments.push({
        id: demoId(7, comment),
        post_id: post.id,
        author: personId(reply.from),
        private_to_post_author: reply.secret === true,
        body: reply.body,
        created_at: new Date(at + (rank + 1) * 1_500_000).toISOString(),
        edited_at: null,
      });
    });
  });
}

function seedOutings(world: World, me: Name): void {
  const rows: Array<[string, string, number, string, string, number, number | null, Name, number]> =
    [
      ['Blablarun Lunéville', '54329', 3, '18:30', 'running', 45, 7, 'vincent', 10],
      ['Marche au parc de la Pépinière', '54395', 6, '10:00', 'walking_hiking', 60, 5, 'marie', 4],
      ['Natation du mardi', '54547', 2, '19:30', 'swimming', 45, null, 'oceane', 3],
      ['Boucle vélo du dimanche', '54329', 7, '09:30', 'cycling', 90, 28, 'william', 5],
      ['Course au plan d’eau', '57463', 4, '18:45', 'running', 50, 8, 'samuel', 6],
    ];
  world.outings = rows.map(
    ([title, commune, weekday, time, sport, minutes, km, by, others], index) => ({
      id: demoId(8, index + 1),
      title,
      commune_id: commune,
      weekday,
      start_time: time,
      activity_type_id: activityId(sport),
      duration_minutes: minutes,
      route_km: km,
      is_public: true,
      organizer: personId(by),
      others,
      joined: index === 0 && me !== 'stephane',
      cancelled: false,
    }),
  );
}

function seedChallenges(world: World, me: Name, weekly: number): void {
  const start = monday(today());
  const other = (name: Name, pct: number, extra: Partial<Participant> = {}): Participant => ({
    user_id: personId(name),
    status: 'accepted',
    team: null,
    goal_label: null,
    target_value: null,
    pct,
    bingo_cells: [],
    ...extra,
  });
  const mine = (extra: Partial<Participant> = {}): Participant =>
    other(me, 0, { pct: null, ...extra });
  const friends = (['axel', 'prisca', 'william', 'maellia'] as Name[]).filter(
    (name) => name !== me,
  );
  const [first, second, third] = friends as [Name, Name, Name];
  const base = { cancelled_at: null, target_sessions: null, others_sessions: 0, others_count: 0 };
  const rows: Array<Omit<Challenge, 'id'>> = [
    {
      ...base,
      creator: world.user_id,
      format: 'week_contract',
      title: 'Chacun tient sa semaine',
      starts_on: start,
      ends_on: addDays(start, 6),
      metric: 'sessions',
      mode: 'coop',
      participants: [mine({ target_value: weekly }), other(first, 67), other(second, 100)],
    },
    {
      ...base,
      creator: personId(first),
      format: 'bingo',
      title: 'Bingo des cinq envies',
      starts_on: start,
      ends_on: addDays(start, 13),
      metric: 'sessions',
      mode: 'coop',
      participants: [mine({ bingo_cells: [1, 2, 4] }), other(first, 40), other(third, 80)],
    },
    {
      ...base,
      creator: personId(second),
      format: 'relative_effort',
      title: 'Notre mois en minutes',
      starts_on: addDays(start, -21),
      ends_on: addDays(start, 6),
      metric: 'minutes',
      mode: 'coop',
      participants: [mine({ target_value: weekly * 150 }), other(second, 92), other(third, 88)],
    },
    {
      ...base,
      creator: personId(second),
      format: 'team_vs_team',
      title: 'Lunéville contre Nancy',
      starts_on: addDays(start, -7),
      ends_on: addDays(start, 6),
      metric: 'sessions',
      mode: 'duel',
      participants: [
        mine({ target_value: weekly * 2, team: 1 }),
        other(first, 95, { team: 1 }),
        other(second, 100, { team: 2 }),
        other('matis' as Name, 85, { team: 2 }),
      ],
    },
    {
      ...base,
      creator: personId('mathieu'),
      format: 'crossed_caps',
      title: 'À chacun son cap',
      starts_on: start,
      ends_on: addDays(start, 27),
      metric: 'sessions',
      mode: 'coop',
      participants: [
        mine({ status: 'invited' }),
        other('mathieu', 55, { goal_label: '6 tractions strictes' }),
      ],
    },
    {
      ...base,
      creator: null,
      format: 'community',
      title: '500 séances ensemble ce mois-ci',
      starts_on: addDays(start, -21),
      ends_on: addDays(start, 6),
      metric: 'sessions',
      mode: 'coop',
      target_sessions: 500,
      others_sessions: 371,
      others_count: 46,
      participants: [other(first, 11), other(second, 9)],
    },
  ];
  world.challenges = rows.map((row, index) => ({ ...row, id: demoId(9, index + 1) }));
}

const SHARED_WITH_FRIENDS = ['completed_activity', 'activity_type', 'result_status'];
const SHARED_WITH_CLOSE = [...SHARED_WITH_FRIENDS, 'planned_activity', 'planned_day', 'goal_text'];

function emptyWorld(persona: DemoPersona, userId: string): World {
  return {
    persona,
    seeded_on: today(),
    user_id: userId,
    email: `${persona}@example.org`,
    registered: false,
    signed_in: false,
    profile: null,
    practice: null,
    practice_changes: [],
    activities: systemActivities(),
    preferences: [],
    sessions: [],
    feelings: {},
    reasons: [],
    adaptations: {},
    moves: [],
    reviews: [],
    goals: [],
    routine: [],
    routine_weeks: [],
    week_choices: [],
    trends: [],
    people: [],
    blocked: [],
    friends_activity: [],
    friends_planned: [],
    support_inbox: [],
    support_sent: [],
    encouragements: [],
    encouragements_sent: [],
    session_details: {},
    session_visibility: {},
    slot_details: {},
    invites: [],
    posts: [],
    comments: [],
    comment_mode: 'salon',
    photos: {},
    outings: [],
    challenges: [],
    sharing: [],
    person_sharing: {},
    session_sharing: [],
    notifications: {
      session_reminder: true,
      weekly_review_reminder: true,
      encouragement_received: true,
      support_request_received: true,
      friendship_action: true,
    },
    quiet_hours: { start: '21:00:00', end: '08:00:00' },
    person_notifications: {},
    tags: [],
    feedback: [],
    body: { consent: null, entries: [] },
    study: { participant: null, completed: [], deferred: [], due: null },
  };
}

/** Les créneaux de l'histoire. Les semaines jusqu'à la prochaine ont déjà leurs séances. */
function seedRoutine(world: World, profile: Profile): void {
  const sports = systemActivities();
  world.routine = weekDays(profile.normal).map((day, index) => {
    const slot = profile.slots[index % profile.slots.length]!;
    const activity = sports.find((row) => row.canonical_key === slot.sport)!;
    return {
      id: demoId(20, index + 1),
      activity_type_id: activity.id,
      activity_label: activity.label,
      weekday: day + 1,
      moment: null,
      fixed_time: slot.time ?? null,
      planned_duration_minutes: slot.minutes,
      planned_distance_meters: slot.km ? slot.km * 1000 : null,
      company: slot.company ?? null,
      plan_b_description: slot.planB ?? null,
    };
  });
  world.routine_weeks = world.routine.map((slot) => ({
    slot_id: slot.id,
    week_start: addDays(monday(today()), 7),
    session_id: null,
    session_updated_at: null,
  }));
}

export function seedWorld(persona: DemoPersona): World {
  if (persona === 'new_user') {
    const world = emptyWorld(persona, demoId(2, 99));
    // Les sorties publiques et le défi commun existent déjà pour une personne qui arrive.
    seedOutings(world, 'maxime');
    seedChallenges(world, 'maxime', 2);
    world.outings.forEach((outing) => (outing.joined = false));
    world.challenges = world.challenges.filter((challenge) => challenge.format === 'community');
    return world;
  }
  const profile = PROFILES[persona];
  const world = emptyWorld(persona, personId(persona));
  const start = addDays(monday(today()), -21);
  const joined = parisInstant(addDays(start, -1), '18:00');
  world.registered = true;
  world.signed_in = true;
  world.profile = {
    user_id: world.user_id,
    display_name: PEOPLE[persona],
    social_handle: persona,
    timezone: 'Europe/Paris',
    review_day_of_week: 7,
    review_time_local: '19:00:00',
    onboarding_completed_at: joined,
    created_at: joined,
  };
  world.practice = {
    user_id: world.user_id,
    current_situation: profile.situation,
    why_text: profile.why,
    goal_text: profile.goal,
    realistic_min_sessions_per_week: profile.min,
    normal_sessions_per_week: profile.normal,
  };
  world.preferences = profile.sports.map((sport, index) => ({
    activity_type_id: activityId(sport),
    sort_order: index,
  }));
  entriesFor(profile).forEach((entry, index) => addSession(world, entry, index));
  world.goals = seedGoals(profile.goals);
  seedRoutine(world, profile);
  world.people = seedPeople(persona, profile.close);
  seedFeed(world, profile.close, persona);
  seedOutings(world, persona);
  seedChallenges(world, persona, profile.normal);

  world.reviews = [0, 7].map((offset, index) => {
    const at = parisInstant(addDays(start, offset + 6), '19:10');
    return {
      id: demoId(10, index + 1),
      user_id: world.user_id,
      week_start: addDays(start, offset),
      helped_or_complicated_text:
        index === 0
          ? 'Les réunions du soir m’ont compliqué la semaine.'
          : 'Prévoir le Plan B le dimanche m’a aidé à ne pas annuler.',
      wants_change: index === 0 ? 'yes' : 'no',
      last_client_request_id: demoId(11, index + 1),
      created_at: at,
      updated_at: at,
    };
  });

  const repeated = world.reasons.filter((row) => row.reason_id === reasonId('schedule_time'));
  if (repeated.length >= 3)
    world.trends.push({
      id: demoId(12, 1),
      user_id: world.user_id,
      trend_type: 'recurring_reason',
      title: 'Un motif revient dans vos écarts',
      statement: `Le moment prévu ne convenait plus a été indiqué comme raison principale ${repeated.length} fois sur les 6 dernières semaines.`,
      numerator: repeated.length,
      denominator: null,
      status: 'new',
      generated_at: parisInstant(addDays(today(), -1), '20:00'),
      reason_id: reasonId('schedule_time'),
    });

  const lead = world.people.find((person) => person.close)!;
  const colleague = world.people.find((person) => person.close && person !== lead) ?? lead;
  world.support_inbox = [
    {
      support_request_id: demoId(13, 1),
      requester: colleague.user_id,
      created_at: new Date(Date.now() - 5_400_000).toISOString(),
      closed_at: null,
      response_reaction_key: null,
      responded_at: null,
    },
  ];
  world.encouragements_sent = [demoId(21, 1), demoId(21, 2), demoId(21, 3)];
  world.encouragements = [
    {
      id: demoId(14, 1),
      sender: lead.user_id,
      reaction_key: 'bien_joue',
      created_at: new Date(Date.now() - 20 * 3_600_000).toISOString(),
    },
  ];
  const [a, b, c] = world.people.filter((person) => person.status === 'accepted') as [
    Person,
    Person,
    Person,
  ];
  world.friends_activity = [
    {
      owner: a.user_id,
      session_id: demoId(15, 1),
      activity_label: 'Course',
      result_status: 'completed_adapted',
      duration_minutes: null,
      distance_meters: null,
      was_moved: false,
    },
    {
      owner: b.user_id,
      session_id: demoId(15, 2),
      activity_label: 'Renforcement / musculation',
      result_status: 'completed_as_planned',
      duration_minutes: 30,
      distance_meters: null,
      was_moved: false,
    },
    {
      owner: c.user_id,
      session_id: demoId(15, 3),
      activity_label: 'Natation',
      result_status: 'completed_spontaneous',
      duration_minutes: null,
      distance_meters: null,
      was_moved: false,
    },
  ];
  world.friends_planned = [
    {
      owner: a.user_id,
      session_id: demoId(16, 1),
      activity_label: 'Course',
      planned_date: addDays(today(), 1),
      planned_time: null,
    },
  ];
  world.sharing = [
    ...SHARED_WITH_FRIENDS.map((key) => ({
      audience: 'friend',
      permission_key: key,
      allowed: true,
    })),
    ...SHARED_WITH_CLOSE.map((key) => ({
      audience: 'close_friend',
      permission_key: key,
      allowed: true,
    })),
  ];
  world.tags = [
    { id: demoId(17, 1), label: 'Blablarun', tone: 'plum', created_at: joined },
    { id: demoId(17, 2), label: 'Maison', tone: 'mint', created_at: joined },
  ];
  world.study = {
    participant: {
      participant_code: `P0${NAMES.indexOf(persona) + 1}`,
      enrolled_at: joined,
      withdrawn_at: null,
      choice: null,
      choice_at: null,
    },
    completed: [
      { milestone: 'J0', kind: 'initial', submitted_at: joined },
      { milestone: 'J14', kind: 'mid', submitted_at: parisInstant(addDays(start, 14), '20:00') },
    ],
    deferred: [],
    due: null,
  };
  return world;
}
