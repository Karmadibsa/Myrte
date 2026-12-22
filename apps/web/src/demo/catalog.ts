/** Référentiels de la base, recopiés pour la démo (activités, motifs, réactions, communes). */
export type ActivityType = {
  id: string;
  canonical_key: string | null;
  label: string;
  is_system: boolean;
  owner_user_id: string | null;
  supports_duration: boolean;
  supports_distance: boolean;
  hidden_at: string | null;
  created_at: string;
};

/** Identifiant stable au format UUID : `group` désigne le type d'objet, `index` son rang. */
export const demoId = (group: number, index: number): string =>
  `00000000-0000-4000-8000-${group.toString(16).padStart(4, '0')}${index.toString(16).padStart(8, '0')}`;

const SYSTEM: Array<[key: string, label: string, distance: boolean]> = [
  ['walking_hiking', 'Marche / randonnée', true],
  ['running', 'Course', true],
  ['cycling', 'Vélo', true],
  ['strength', 'Renforcement / musculation', false],
  ['fitness_group', 'Fitness / cours collectif', false],
  ['swimming', 'Natation', true],
  ['team_sport', 'Sport collectif', false],
  ['racket_sport', 'Sport de raquette', false],
  ['dance', 'Danse', false],
  ['combat_sport', 'Sport de combat', false],
  ['mobility_yoga', 'Mobilité / yoga', false],
  ['trail_running', 'Trail', true],
];

export const systemActivities = (): ActivityType[] =>
  SYSTEM.map(([canonical_key, label, supports_distance], index) => ({
    id: demoId(1, index + 1),
    canonical_key,
    label,
    is_system: true,
    owner_user_id: null,
    supports_duration: true,
    supports_distance,
    hidden_at: null,
    created_at: '2026-01-01T00:00:00.000Z',
  }));

export const activityId = (key: string): string => {
  const index = SYSTEM.findIndex(([canonical]) => canonical === key);
  if (index < 0) throw new Error(`Activité inconnue : ${key}`);
  return demoId(1, index + 1);
};

const REASONS: Array<[key: string, label: string]> = [
  ['schedule_time', 'Le moment prévu ne convenait plus'],
  ['unexpected_change', 'Un imprévu a changé mes plans'],
  ['fatigue_energy', 'Je manquais d’énergie'],
  ['motivation', 'Je n’avais pas envie / du mal à me motiver'],
  ['not_feeling_up_to_it', 'Je ne me sentais pas en condition'],
  ['weather_conditions', 'Les conditions météo ont joué'],
  ['equipment_place_transport', 'Matériel, lieu ou transport'],
  ['different_opportunity_with_someone', 'Une autre occasion avec quelqu’un s’est présentée'],
  ['personal_choice', 'J’ai fait un autre choix'],
  ['other', 'Autre'],
];
export const reasonCatalog = REASONS.map(([canonical_key, label_fr], index) => ({
  id: index + 1,
  canonical_key,
  label_fr,
  sort_order: (index + 1) * 10,
  active: true,
}));
export const reasonId = (key: string): number =>
  REASONS.findIndex(([canonical]) => canonical === key) + 1;

export const reactionCatalog = [
  { key: 'bravo', label_fr: 'Bravo', sort_order: 10, active: true },
  { key: 'courage', label_fr: 'Courage', sort_order: 20, active: true },
  { key: 'bien_joue', label_fr: 'Bien joué', sort_order: 30, active: true },
  {
    key: 'boost_short',
    label_fr: 'Même 20 min en EF, ça compte !',
    sort_order: 110,
    active: true,
  },
  {
    key: 'boost_first_minutes',
    label_fr: 'Lance juste les 5 premières minutes !',
    sort_order: 120,
    active: true,
  },
  {
    key: 'boost_with_you',
    label_fr: 'Je suis avec toi. Tu peux aussi adapter la séance si tu en as besoin.',
    sort_order: 130,
    active: true,
  },
  {
    key: 'boost_walk',
    label_fr: 'Une marche tranquille, ça compte aussi.',
    sort_order: 140,
    active: true,
  },
  {
    key: 'boost_together',
    label_fr: 'On la fait ensemble cette semaine ?',
    sort_order: 150,
    active: true,
  },
  {
    key: 'boost_other_day',
    label_fr: 'Et si tu la décalais à un jour plus calme ?',
    sort_order: 160,
    active: true,
  },
  {
    key: 'boost_rest',
    label_fr: 'Si tu as besoin de souffler, repose-toi. Ça fait partie du rythme.',
    sort_order: 170,
    active: true,
  },
  {
    key: 'boost_listen',
    label_fr: 'Prends ton temps. Je suis là si tu veux en parler.',
    sort_order: 180,
    active: true,
  },
];

export type Commune = {
  id: string;
  name: string;
  department: string;
  population: number;
  lat: number;
  lon: number;
};
const COMMUNES: Array<[string, string, string, number, number, number]> = [
  ['54395', 'Nancy', '54', 104260, 48.6921, 6.1844],
  ['54547', 'Vandœuvre-lès-Nancy', '54', 30009, 48.6567, 6.1685],
  ['54329', 'Lunéville', '54', 17800, 48.5933, 6.4936],
  ['54528', 'Toul', '54', 15500, 48.675, 5.8917],
  ['54431', 'Pont-à-Mousson', '54', 14400, 48.9053, 6.0547],
  ['54304', 'Laxou', '54', 14100, 48.6858, 6.1525],
  ['54578', 'Villers-lès-Nancy', '54', 14200, 48.6731, 6.1547],
  ['54357', 'Maxéville', '54', 9900, 48.7122, 6.1639],
  ['54482', 'Saint-Max', '54', 9900, 48.7036, 6.2086],
  ['54274', 'Jarville-la-Malgrange', '54', 9300, 48.6694, 6.2033],
  ['54257', 'Heillecourt', '54', 5600, 48.6492, 6.1947],
  ['54039', 'Baccarat', '54', 4300, 48.4506, 6.7414],
  ['57463', 'Metz', '57', 120900, 49.1193, 6.1757],
  ['57672', 'Thionville', '57', 42800, 49.3581, 6.1683],
  ['57631', 'Sarreguemines', '57', 20800, 49.11, 7.0675],
  ['88160', 'Épinal', '88', 32200, 48.1724, 6.4496],
  ['88413', 'Saint-Dié-des-Vosges', '88', 19300, 48.2842, 6.9492],
  ['88196', 'Gérardmer', '88', 7700, 48.0706, 6.8767],
  ['55029', 'Bar-le-Duc', '55', 14600, 48.7728, 5.1606],
  ['67482', 'Strasbourg', '67', 291300, 48.5734, 7.7521],
  ['68066', 'Colmar', '68', 67700, 48.0794, 7.3585],
  ['51454', 'Reims', '51', 179400, 49.2583, 4.0317],
  ['21231', 'Dijon', '21', 159300, 47.322, 5.0415],
  ['75056', 'Paris', '75', 2113700, 48.8566, 2.3522],
  ['69123', 'Lyon', '69', 522200, 45.764, 4.8357],
  ['13055', 'Marseille', '13', 873000, 43.2965, 5.3698],
  ['31555', 'Toulouse', '31', 504000, 43.6047, 1.4442],
  ['33063', 'Bordeaux', '33', 261800, 44.8378, -0.5792],
  ['59350', 'Lille', '59', 236200, 50.6292, 3.0573],
  ['44109', 'Nantes', '44', 323200, 47.2184, -1.5536],
  ['35238', 'Rennes', '35', 225100, 48.1173, -1.6778],
  ['34172', 'Montpellier', '34', 302500, 43.6108, 3.8767],
];
export const communes: Commune[] = COMMUNES.map(([id, name, department, population, lat, lon]) => ({
  id,
  name,
  department,
  population,
  lat,
  lon,
}));

export function distanceKm(from: Commune, to: Commune): number {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const a =
    Math.sin(rad(to.lat - from.lat) / 2) ** 2 +
    Math.cos(rad(from.lat)) * Math.cos(rad(to.lat)) * Math.sin(rad(to.lon - from.lon) / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(a)));
}
