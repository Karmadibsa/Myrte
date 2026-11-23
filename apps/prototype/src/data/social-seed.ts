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
        authorName: 'Prisca B.',
        text: 'Présente ! Parfait pour garder le rythme sans pression de chrono.',
        isPrivateForAuthor: false,
      },
      {
        id: 'com-2',
        authorId: 'thomas',
        authorName: 'Thomas P.',
        text: 'Je regarde si je peux passer après le travail depuis Nancy.',
        isPrivateForAuthor: false,
      },
      {
        id: 'com-3',
        authorId: 'prisca',
        authorName: 'Prisca B.',
        text: 'Mot personnel (cadenas) : merci pour ton boost d’hier soir, ça m’a évité d’annuler !',
        isPrivateForAuthor: true,
      },
    ],
  },
  {
    id: 'post-prisca-adapt',
    authorId: 'prisca',
    authorName: 'Prisca B.',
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
        authorName: 'Stéphane G.',
        text: 'Clairement le plus dur c’est de partir pour 10 min, bien joué !',
        isPrivateForAuthor: false,
      },
    ],
  },
  {
    id: 'post-stephane-planb',
    authorId: 'stephane',
    authorName: 'Stéphane G.',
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
];

export const INITIAL_BINGO_CELLS: BingoCell[] = [
  {
    id: 'bingo-1',
    label: '1. Séance principale / Endurance (EF)',
    hint: 'Valide avec n’importe quelle sortie en aisance respiratoire.',
    completed: true,
  },
  {
    id: 'bingo-2',
    label: '2. Renforcement musculaire / Gainage',
    hint: '20 à 30 min à la maison comptent pleinement !',
    completed: true,
  },
  {
    id: 'bingo-3',
    label: '3. Séance Plaisir / Variété (ou Rythme)',
    hint: 'Peut se valider en 2e dimension d’une séance multi-objectifs.',
    completed: false,
  },
  {
    id: 'bingo-4',
    label: '4. Sortie Sociale (Blablarun) ou Extérieur',
    hint: 'Cumulable avec la case 1 lors d’une sortie EF collective.',
    completed: true,
  },
  {
    id: 'bingo-5',
    label: '5. Récupération + Encourager un ami',
    hint: 'Validable indépendamment même avec 2 séances/semaine.',
    completed: false,
  },
];

export const INITIAL_TEAM_PARTICIPANTS: TeamParticipant[] = [
  { id: 'axel', name: 'Axel M.', rhythmSessions: 4, currentEffortPct: 100 },
  { id: 'prisca', name: 'Prisca B.', rhythmSessions: 3, currentEffortPct: 95 },
  { id: 'william', name: 'William M.', rhythmSessions: 3, currentEffortPct: 105 },
  { id: 'maellia', name: 'Maëllia M.', rhythmSessions: 3, currentEffortPct: 100 },
  { id: 'stephane', name: 'Stéphane G.', rhythmSessions: 2, currentEffortPct: 100 },
  { id: 'matis', name: 'Matis B.', rhythmSessions: 2, currentEffortPct: 85 },
];

export const INITIAL_COOP_CONTRIBUTIONS: CoopContribution[] = [
  { memberId: 'axel', name: 'Axel M.', sessionsCount: 13, effortPct: 92 },
  { memberId: 'prisca', name: 'Prisca B.', sessionsCount: 9, effortPct: 88 },
  { memberId: 'william', name: 'William M.', sessionsCount: 11, effortPct: 105 },
  { memberId: 'stephane', name: 'Stéphane G.', sessionsCount: 7, effortPct: 95 },
  { memberId: 'marie', name: 'Marie L.', sessionsCount: 6, effortPct: 80 },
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
    organizer: 'Prisca B.',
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
    organizer: 'Marie L. & Mathieu L.',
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

export const SOS_QUICK_BOOSTS: readonly string[] = [
  'Même 20 min en EF, ça compte !',
  'Lance juste les 5 premières minutes, tu verras après.',
  'Je suis avec toi : tu peux aussi adapter la séance ce soir.',
];
