import type {
  BingoCell,
  CoopContribution,
  LocalOuting,
  TeamParticipant,
} from '../social/challenge-scoring';

export type ReactionKind = 'motivate' | 'solid' | 'adapted' | 'cap';

export interface FeedComment {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  isPrivateForAuthor: boolean;
  editedAt?: string;
}

export interface FeedPost {
  id: string;
  authorId: string;
  authorName: string;
  authorBadge: string;
  visibility: 'friends' | 'close_friends';
  postKind: 'session' | 'bilan' | 'free';
  title: string;
  summary: string;
  timeLabel: string;
  reactions: Record<ReactionKind, number>;
  myReaction?: ReactionKind;
  comments: FeedComment[];
  photoDataUrl?: string;
  photoCaption?: string;
  editedAt?: string;
  reported?: boolean;
}

export interface FriendRequestItem {
  id: string;
  memberId: string;
  memberName: string;
  city: string;
  mutualCount: number;
  kind: 'friend' | 'close_friend';
  direction: 'incoming' | 'outgoing';
  note?: string;
}

export interface RelationOverride {
  memberId: string;
  shareSessions: 'inherit' | 'allow' | 'deny';
  shareGoals: 'inherit' | 'allow' | 'deny';
  sharePlanB: 'inherit' | 'allow' | 'deny';
  allowSos: boolean;
  allowEncouragements: boolean;
}

export interface CustomChallengeItem {
  id: string;
  title: string;
  format: 'effort' | 'relay' | 'bingo' | 'caps' | 'teams' | 'coop';
  duration: '1w' | '4w';
  startMode: 'today' | 'next_monday';
  targetSummary: string;
  participantIds: string[];
  joined: boolean;
  createdByPersona: 'axel' | 'prisca' | 'stephane' | 'new_user';
}

export const INITIAL_FEED_POSTS: FeedPost[] = [
  {
    id: 'post-axel-blabla',
    authorId: 'axel',
    authorName: 'Axel M.',
    authorBadge: 'Course · Blablarun',
    visibility: 'friends',
    postKind: 'free',
    title: 'Qui vient au Blablarun mercredi 18h30 à Lunéville ?',
    summary:
      'Allure discussion (EF 45 min), tout le monde est bienvenu même pour 25 min en mode reprise.',
    timeLabel: 'Il y a 2 h',
    reactions: { motivate: 4, solid: 3, adapted: 1, cap: 0 },
    comments: [
      {
        id: 'com-1',
        authorId: 'prisca',
        authorName: 'Prisca M.',
        text: 'Présente ! Parfait pour garder le rythme sans pression de chrono.',
        isPrivateForAuthor: false,
      },
      {
        id: 'com-2',
        authorId: 'thomas',
        authorName: 'Thomas M.',
        text: 'Je regarde si je peux passer après le travail depuis Nancy.',
        isPrivateForAuthor: false,
      },
      {
        id: 'com-3',
        authorId: 'prisca',
        authorName: 'Prisca M.',
        text: 'Merci pour ton boost d’hier soir, ça m’a évité d’annuler !',
        isPrivateForAuthor: true,
      },
    ],
  },
  {
    id: 'post-prisca-adapt',
    authorId: 'prisca',
    authorName: 'Prisca M.',
    authorBadge: 'Ami proche ★ · Adapté',
    visibility: 'friends',
    postKind: 'session',
    title: 'Séance adaptée : 25 min EF au lieu de 40 min',
    summary:
      'Grosse fatigue en rentrant : j’ai raccourci à 25 min après le boost d’Axel, aucune culpabilité !',
    timeLabel: 'Hier · 19:40',
    reactions: { motivate: 3, solid: 2, adapted: 5, cap: 0 },
    comments: [
      {
        id: 'com-4',
        authorId: 'stephane',
        authorName: 'Stéphane S.',
        text: 'Clairement le plus dur c’est de partir pour 10 min, bien joué !',
        isPrivateForAuthor: false,
      },
    ],
  },
  {
    id: 'post-stephane-planb',
    authorId: 'stephane',
    authorName: 'Stéphane S.',
    authorBadge: 'Collègue · Plan de secours',
    visibility: 'friends',
    postKind: 'session',
    title: 'Plan B activé : 25 min Pause midi autour du bureau',
    summary:
      'Réunion décalée hier à 18h30 : bascule en 1 clic sur le créneau de secours du jeudi midi.',
    timeLabel: 'Jeudi · 13:05',
    reactions: { motivate: 2, solid: 4, adapted: 4, cap: 0 },
    comments: [],
  },
  {
    id: 'post-william-cap',
    authorId: 'william',
    authorName: 'William M.',
    authorBadge: 'Cap 10 km',
    visibility: 'friends',
    postKind: 'session',
    title: 'Boucle 8 km validée (+1 km vs semaine dernière)',
    summary: 'En préparation du cap 10 km avec un dénivelé doux.',
    timeLabel: 'Samedi · 10:20',
    reactions: { motivate: 2, solid: 2, adapted: 0, cap: 4 },
    comments: [],
  },
  {
    id: 'post-marie-piscine',
    authorId: 'marie',
    authorName: 'Marie R.',
    authorBadge: 'Natation · Reprise',
    visibility: 'friends',
    postKind: 'free',
    title: 'Première piscine depuis l’été',
    summary:
      '800 m en alternant crawl et brasse, sans chrono. Le plus dur était de pousser la porte du vestiaire.',
    timeLabel: 'Vendredi · 19:40',
    reactions: { motivate: 6, solid: 2, adapted: 1, cap: 0 },
    comments: [
      {
        id: 'com-marie-1',
        authorId: 'oceane',
        authorName: 'Océane',
        text: 'Le plus dur, c’est vraiment la porte du vestiaire. On y retourne ensemble mardi ?',
        isPrivateForAuthor: false,
      },
    ],
  },
  {
    id: 'post-samuel-bilan',
    authorId: 'samuel',
    authorName: 'Samuel M.',
    authorBadge: 'Bilan de semaine',
    visibility: 'friends',
    postKind: 'bilan',
    title: 'Semaine 3 : 3 séances sur 3, dont une adaptée',
    summary:
      'Fractionné remplacé par 30 min d’endurance après une journée à rallonge. Ça compte, et ça m’a évité de tout lâcher.',
    timeLabel: 'Dimanche · 20:15',
    reactions: { motivate: 3, solid: 5, adapted: 6, cap: 0 },
    comments: [],
  },
  {
    id: 'post-vincent-trail',
    authorId: 'vincent',
    authorName: 'Vincent D.',
    authorBadge: 'Trail · Forêt de Mondon',
    visibility: 'friends',
    postKind: 'session',
    title: 'Sortie longue en forêt : 12 km, 180 m de D+',
    summary:
      'Brume le matin, sentiers boueux. Allure tranquille, on s’est arrêtés deux fois pour regarder.',
    timeLabel: 'Dimanche · 11:30',
    reactions: { motivate: 5, solid: 3, adapted: 0, cap: 2 },
    comments: [
      {
        id: 'com-vincent-1',
        authorId: 'axel',
        authorName: 'Axel M.',
        text: 'Je prends la même boucle dimanche prochain. Tu me gardes un coin sans boue ?',
        isPrivateForAuthor: false,
      },
    ],
  },
  {
    id: 'post-maellia-planb',
    authorId: 'maellia',
    authorName: 'Maëllia M.',
    authorBadge: 'Plan de secours',
    visibility: 'friends',
    postKind: 'session',
    title: 'Pluie battante : le Plan B a sauvé ma séance',
    summary:
      'Course annulée à 18 h, renfo de 20 min dans le salon à la place. Rien de héroïque, mais la semaine tient.',
    timeLabel: 'Mercredi · 18:50',
    reactions: { motivate: 2, solid: 3, adapted: 5, cap: 0 },
    comments: [],
  },
  {
    id: 'post-oceane-pause',
    authorId: 'oceane',
    authorName: 'Océane',
    authorBadge: 'Reprise',
    visibility: 'close_friends',
    postKind: 'free',
    title: 'Un petit coup de mou, et ça va mieux',
    summary:
      'Trois semaines sans bouger à cause du travail. Je reprends demain avec 20 minutes de marche rapide, pas plus.',
    timeLabel: 'Mardi · 21:05',
    reactions: { motivate: 7, solid: 1, adapted: 0, cap: 0 },
    comments: [
      {
        id: 'com-oceane-1',
        authorId: 'prisca',
        authorName: 'Prisca M.',
        text: 'Bien vu de commencer petit. Je t’accompagne demain si tu veux.',
        isPrivateForAuthor: false,
      },
    ],
  },
  {
    id: 'post-mathieu-cap',
    authorId: 'mathieu',
    authorName: 'Mathieu R.',
    authorBadge: 'Cap · Tractions',
    visibility: 'friends',
    postKind: 'session',
    title: 'Cap franchi : 5 tractions strictes',
    summary: 'Objectif fixé il y a un mois, atteint ce matin. Je passe à 6 sans me presser.',
    timeLabel: 'Lundi · 07:45',
    reactions: { motivate: 4, solid: 2, adapted: 0, cap: 9 },
    comments: [],
  },
];

export const INITIAL_BINGO_CELLS: BingoCell[] = [
  {
    id: 'bingo-1',
    label: 'Séance principale / Endurance (EF)',
    hint: 'Valide avec n’importe quelle sortie en aisance respiratoire.',
    completed: true,
  },
  {
    id: 'bingo-2',
    label: 'Renforcement musculaire / Gainage',
    hint: '20 à 30 min à la maison comptent pleinement !',
    completed: true,
  },
  {
    id: 'bingo-3',
    label: 'Séance Plaisir / Variété (ou Rythme)',
    hint: 'Peut se valider en 2e dimension d’une séance multi-objectifs.',
    completed: false,
  },
  {
    id: 'bingo-4',
    label: 'Sortie Sociale (Blablarun) ou Extérieur',
    hint: 'Cumulable lors d’une sortie EF collective.',
    completed: true,
  },
  {
    id: 'bingo-5',
    label: 'Récupération + Encourager un ami',
    hint: 'Validable indépendamment même avec 2 séances/semaine.',
    completed: false,
  },
];

export const INITIAL_TEAM_PARTICIPANTS: TeamParticipant[] = [
  { id: 'axel', name: 'Axel M.', rhythmSessions: 4, currentEffortPct: 100 },
  { id: 'prisca', name: 'Prisca M.', rhythmSessions: 3, currentEffortPct: 95 },
  { id: 'william', name: 'William M.', rhythmSessions: 3, currentEffortPct: 105 },
  { id: 'maellia', name: 'Maëllia M.', rhythmSessions: 3, currentEffortPct: 100 },
  { id: 'stephane', name: 'Stéphane S.', rhythmSessions: 2, currentEffortPct: 100 },
  { id: 'matis', name: 'Matis C.', rhythmSessions: 2, currentEffortPct: 85 },
];

export const INITIAL_COOP_CONTRIBUTIONS: CoopContribution[] = [
  { memberId: 'axel', name: 'Axel M.', sessionsCount: 13, effortPct: 92 },
  { memberId: 'prisca', name: 'Prisca M.', sessionsCount: 9, effortPct: 88 },
  { memberId: 'william', name: 'William M.', sessionsCount: 11, effortPct: 105 },
  { memberId: 'stephane', name: 'Stéphane S.', sessionsCount: 7, effortPct: 95 },
  { memberId: 'marie', name: 'Marie R.', sessionsCount: 6, effortPct: 80 },
  { memberId: 'community-1', name: 'Membre Non-Ami 1', sessionsCount: 14, effortPct: 120 },
  { memberId: 'community-2', name: 'Membre Non-Ami 2', sessionsCount: 12, effortPct: 100 },
  { memberId: 'community-3', name: 'Membre Non-Ami 3', sessionsCount: 96, effortPct: 100 },
];

export const LOCAL_OUTINGS_SEED: readonly LocalOuting[] = [
  {
    id: 'out-blablarun-luneville',
    title: 'Lun&Run / Blablarun Lunéville · EF 45 min',
    city: 'Lunéville',
    dayLabel: 'Mercredi',
    fixedTime: '18:30',
    sportId: 'running',
    sportLabel: 'Course à pied',
    minutes: 45,
    km: 7,
    organizer: 'Groupe Lun&Run',
    participantsCount: 11,
  },
  {
    id: 'out-canal-marne',
    title: 'Marche active Canal de la Marne au Rhin',
    city: 'Lunéville',
    dayLabel: 'Dimanche',
    fixedTime: '09:30',
    sportId: 'walking',
    sportLabel: 'Marche active / Rando',
    minutes: 50,
    km: 5,
    organizer: 'Prisca M.',
    participantsCount: 4,
  },
  {
    id: 'out-pepiniere-nancy',
    title: 'Footing convivial Parc de la Pépinière',
    city: 'Nancy',
    dayLabel: 'Samedi',
    fixedTime: '10:00',
    sportId: 'running',
    sportLabel: 'Course à pied',
    minutes: 40,
    km: 6,
    organizer: 'Marie R. & Mathieu R.',
    participantsCount: 7,
  },
  {
    id: 'out-cotes-toul',
    title: 'Sortie Trail doux Côtes de Toul',
    city: 'Toul',
    dayLabel: 'Dimanche',
    fixedTime: '09:00',
    sportId: 'trail',
    sportLabel: 'Trail',
    minutes: 65,
    km: 9,
    organizer: 'William M.',
    participantsCount: 5,
  },
  {
    id: 'out-meurthe-velo',
    title: 'Vélo tranquille Vallée de la Meurthe',
    city: 'Baccarat',
    dayLabel: 'Samedi',
    fixedTime: '09:15',
    sportId: 'cycling',
    sportLabel: 'Vélo / Cyclisme',
    minutes: 75,
    km: 24,
    organizer: 'Vincent D.',
    participantsCount: 4,
  },
];

export const INITIAL_FRIEND_REQUESTS: FriendRequestItem[] = [
  {
    id: 'req-florian-cf',
    memberId: 'florian',
    memberName: 'Florian M.',
    city: 'Lunéville',
    mutualCount: 3,
    kind: 'close_friend',
    direction: 'incoming',
    note: 'Souhaite activer le lien réciproque Ami proche ★ (SOS + boosts)',
  },
  {
    id: 'req-nina-friend',
    memberId: 'nina',
    memberName: 'Nina L.',
    city: 'Lunéville',
    mutualCount: 2,
    kind: 'friend',
    direction: 'incoming',
    note: 'Rencontrée au Blablarun de Lunéville',
  },
];

export const DEFAULT_RELATION_OVERRIDES: Record<string, RelationOverride> = {};
