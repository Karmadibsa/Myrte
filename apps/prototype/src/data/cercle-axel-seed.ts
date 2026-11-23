import type { PersonaId } from '../state/prototype-state';

export type ActivePersonaId = Extract<PersonaId, 'axel' | 'prisca' | 'stephane'>;

export type SportId =
  'running' | 'trail' | 'walking' | 'cycling' | 'swimming' | 'strength' | 'other';

export interface SportDefinition {
  id: SportId;
  label: string;
  usesDistanceKm: boolean;
  usesElevation: boolean;
  defaultMinutes: number;
  defaultKm: number;
  tags: readonly string[];
  guideId: string;
}

export interface KnowledgeGuide {
  id: string;
  sportBadge: string;
  title: string;
  oneLineGoal: string;
  concreteCue: string;
  whyItHelps: string;
  fieldTip: string;
}

export interface CircleMemberSeed {
  id: string;
  name: string;
  group: 'famille' | 'collegues' | 'communaute';
  relation: 'self' | 'close_friend' | 'friend' | 'club';
  city: string;
  sessionsPerWeek: number;
  highlightNote: string;
}

export type SessionStatus =
  | 'planned'
  | 'completed_as_planned'
  | 'completed_plus'
  | 'completed_adapted'
  | 'rest_decision'
  | 'cancelled';

export type ObstacleKind =
  'none' | 'work_time' | 'fatigue' | 'weather' | 'mild_discomfort' | 'unexpected';

export type AdaptationType =
  | 'plan_b'
  | 'switched_to_ef'
  | 'reduced_duration'
  | 'other_sport'
  | 'rescheduled'
  | 'sunday_replacement';

export type SocialContextMode = 'solo' | 'duo' | 'group';

export type TimeCueId = 'morning' | 'noon' | 'after_work' | 'evening' | 'flexible' | 'fixed_time';

export interface SessionRecord {
  id: string;
  personaId: ActivePersonaId;
  weekIndex: 1 | 2 | 3 | 4;
  dayLabel: string;
  timeCueLabel: string;
  sportId: SportId;
  sportLabel: string;
  title: string;
  tag: string;
  socialContext: SocialContextMode;
  plannedMinutes: number;
  plannedKm: number;
  plannedElevationM: number;
  planBDescription: string;
  guideId: string;
  status: SessionStatus;
  isToday?: boolean;
  isSpontaneousBonus?: boolean;
  inInitialContract: boolean;
  obstacle: ObstacleKind;
  adaptationType?: AdaptationType;
  usedPlanB?: boolean;
  rescheduledAt?: string;
  counterfactualChecked?: boolean;
  actualMinutes: number;
  actualKm: number;
  actualElevationM: number;
  feelingScale?: number;
  note?: string;
}

export type GoalCategory = 'regularity' | 'sport_cap' | 'wellbeing';
export type GoalDeadlineMode = 'free' | 'flexible_period' | 'exact_date';
export type VisibilityScope = 'private' | 'close_friends' | 'friends';

export interface GoalHistoryPoint {
  label: 'J0' | 'J14' | 'J28';
  value: number;
}

export interface GoalRecord {
  id: string;
  personaId: ActivePersonaId;
  category: GoalCategory;
  title: string;
  currentValue: number;
  targetValue: number;
  unit: string;
  deadlineMode: GoalDeadlineMode;
  deadlineLabel: string;
  visibility: VisibilityScope;
  historyPoints: GoalHistoryPoint[];
}

export interface RoutineSlot {
  id: string;
  personaId: ActivePersonaId;
  planningMode: 'fixed_day' | 'floating_bank';
  dayLabel: string;
  timeCue: TimeCueId;
  fixedTime?: string;
  sportId: SportId;
  sportLabel: string;
  title: string;
  tag: string;
  plannedMinutes: number;
  plannedKm: number;
  plannedElevationM: number;
  socialContext: SocialContextMode;
  planBDescription: string;
}

export interface SosAlertItem {
  id: string;
  senderName: string;
  senderRole: string;
  timeLabel: string;
  message: string;
  sessionTitle: string;
  boostedByMe: boolean;
  boostReply?: string;
}

export interface BodyMetricsTrack {
  showPrivateMetrics: boolean;
  weightKg: GoalHistoryPoint[];
  waistCm: GoalHistoryPoint[];
}

export const TIME_CUE_OPTIONS: readonly { id: TimeCueId; label: string }[] = [
  { id: 'morning', label: 'Au réveil / Matin' },
  { id: 'noon', label: 'Pause midi' },
  { id: 'after_work', label: 'Après le travail' },
  { id: 'evening', label: 'En soirée' },
  { id: 'flexible', label: 'Moment libre' },
  { id: 'fixed_time', label: 'Heure fixe' },
];

export const OBSTACLE_OPTIONS: readonly { id: Exclude<ObstacleKind, 'none'>; label: string }[] = [
  { id: 'fatigue', label: 'Fatigue' },
  { id: 'work_time', label: 'Retard travail / Temps' },
  { id: 'weather', label: 'Météo / Pluie' },
  { id: 'mild_discomfort', label: 'Légère gêne physique' },
  { id: 'unexpected', label: 'Autre imprévu' },
];

export const ADAPTATION_OPTIONS: readonly {
  id: Extract<AdaptationType, 'switched_to_ef' | 'reduced_duration' | 'other_sport'>;
  label: string;
}[] = [
  { id: 'switched_to_ef', label: 'Passé en EF / allure souple' },
  { id: 'reduced_duration', label: 'Durée réduite (ex. 25 min)' },
  { id: 'other_sport', label: 'Autre sport / Renfo maison' },
];

export const SPORTS_CATALOG: readonly SportDefinition[] = [
  {
    id: 'running',
    label: 'Course à pied',
    usesDistanceKm: true,
    usesElevation: false,
    defaultMinutes: 45,
    defaultKm: 7,
    tags: ['EF', 'Fractionné', 'Sortie longue', 'Souple / Récup', 'Blablarun / Sortie sociale'],
    guideId: 'ef',
  },
  {
    id: 'trail',
    label: 'Trail',
    usesDistanceKm: true,
    usesElevation: true,
    defaultMinutes: 65,
    defaultKm: 10,
    tags: ['EF', 'Côtes / D+', 'Sortie longue', 'Rando-course', 'Souple'],
    guideId: 'long_run',
  },
  {
    id: 'walking',
    label: 'Marche active / Rando',
    usesDistanceKm: true,
    usesElevation: false,
    defaultMinutes: 40,
    defaultKm: 4.5,
    tags: ['Marche active', 'Randonnée', 'Balade / Récup'],
    guideId: 'progressivity',
  },
  {
    id: 'cycling',
    label: 'Vélo / Cyclisme',
    usesDistanceKm: true,
    usesElevation: true,
    defaultMinutes: 55,
    defaultKm: 20,
    tags: ['Endurance / Plat', 'Bosses / Grimpe', 'Sortie longue', 'Home-trainer'],
    guideId: 'progressivity',
  },
  {
    id: 'swimming',
    label: 'Piscine / Natation',
    usesDistanceKm: true,
    usesElevation: false,
    defaultMinutes: 40,
    defaultKm: 1.5,
    tags: ['Endurance', 'Fractionné', 'Technique / Éducatifs', 'Détente / Récup'],
    guideId: 'progressivity',
  },
  {
    id: 'strength',
    label: 'Renforcement musculaire',
    usesDistanceKm: false,
    usesElevation: false,
    defaultMinutes: 30,
    defaultKm: 0,
    tags: ['Full body', 'Haut du corps', 'Bas du corps', 'Gainage / Core', 'Mobilité'],
    guideId: 'strength',
  },
  {
    id: 'other',
    label: 'Autre / Sport personnalisé',
    usesDistanceKm: false,
    usesElevation: false,
    defaultMinutes: 45,
    defaultKm: 0,
    tags: ['Cardio', 'Technique', 'Match / Collectif', 'Mobilité / Détente'],
    guideId: 'progressivity',
  },
];

export const KNOWLEDGE_GUIDES: readonly KnowledgeGuide[] = [
  {
    id: 'ef',
    sportBadge: 'Course à pied / Trail',
    title: 'Endurance Fondamentale (EF)',
    oneLineGoal: 'Courir à une allure confortable qui construit la régularité sans épuiser.',
    concreteCue:
      'Test de la parole : vous devez pouvoir prononcer une phrase complète sans haleter.',
    whyItHelps:
      'Environ 75 à 80 % du volume hebdomadaire en aisance respiratoire consolide les tendons et réduit la fatigue mentale entre les séances.',
    fieldTip:
      'Les soirs de fatigue, transformer une séance rapide en 25–30 min d’EF reste pleinement bénéfique pour le rythme.',
  },
  {
    id: 'interval',
    sportBadge: 'Course à pied / Vélo',
    title: 'Séance de Fractionné ou Rythme',
    oneLineGoal:
      'Stimuler le cardio par blocs courts avec une récupération franche entre chaque effort.',
    concreteCue:
      'Effort soutenu mais contrôlé : la dernière répétition doit rester fluide techniquement.',
    whyItHelps:
      'Améliore l’aisance à toutes les allures plus lentes dès qu’on garde au moins 48 h faciles ensuite.',
    fieldTip:
      'Fatigue importante au réveil ou après une grosse journée ? Basculer en EF sans culpabilité évite d’annuler.',
  },
  {
    id: 'long_run',
    sportBadge: 'Trail / Sortie longue',
    title: 'Sortie longue & Rando-course',
    oneLineGoal: 'Habituer le corps à durer en douceur sur les sentiers ou le plat.',
    concreteCue: 'Marcher activement dans les côtes raides fait partie intégrante du trail.',
    whyItHelps:
      'L’enchaînement course facile + marche en montée préserve la fraîcheur musculaire pour la semaine suivante.',
    fieldTip:
      'Si la météo se dégrade, raccourcir la boucle ou passer sur votre Plan de secours conserve la continuité.',
  },
  {
    id: 'strength',
    sportBadge: 'Renforcement · Tous sports',
    title: 'Renforcement musculaire & Prévention',
    oneLineGoal: 'Stabiliser le tronc, les hanches et le haut du corps avec 20 à 35 min ciblées.',
    concreteCue:
      '2 à 3 séries propres (gainage, fentes, tractions assistées) sans aller à l’échec.',
    whyItHelps:
      'Un socle de gainage et de force protège les genoux et soutient la progression en cap sportif (tractions, D+).',
    fieldTip: 'Format idéal en Plan B maison les soirs de pluie ou de retour tardif du travail.',
  },
  {
    id: 'progressivity',
    sportBadge: 'Tous sports',
    title: 'Progressivité & Repos choisi',
    oneLineGoal: 'Ajuster le contrat à la réalité de la semaine plutôt que tout arrêter.',
    concreteCue:
      'En cas de gêne passagère inhabituelle ou de vraie fatigue, choisir du repos est une décision active.',
    whyItHelps:
      'Dans les approches centrées sur l’adhérence durable, sauver 2 séances sur 3 vaut toujours mieux qu’une semaine à zéro.',
    fieldTip:
      'Aucune collecte médicale dans Myrte : utilisez le mode Pause / Allégée quand la semaine déborde.',
  },
  {
    id: 'blablarun',
    sportBadge: 'Collectif / Blablarun',
    title: 'Effet d’entraînement des sorties partagées',
    oneLineGoal: 'S’appuyer sur un rendez-vous convivial à heure fixe pour franchir la porte.',
    concreteCue: 'Allure Blablarun : tout le monde peut discuter du début à la fin du parcours.',
    whyItHelps:
      'Les rendez-vous collectifs réguliers soutiennent la présence sans dépendre uniquement de la volonté individuelle (Stevens et al., 2019).',
    fieldTip:
      'Filtrez les sorties autour de votre ville par rayon en km, sans activer aucune puce GPS.',
  },
];

export const CIRCLE_MEMBERS: readonly CircleMemberSeed[] = [
  {
    id: 'axel',
    name: 'Axel M.',
    group: 'famille',
    relation: 'self',
    city: 'Lunéville',
    sessionsPerWeek: 4,
    highlightNote: 'Créateur (hors stats) · Course EF/Fractionné, Trail D+, Renfo',
  },
  {
    id: 'prisca',
    name: 'Prisca B.',
    group: 'famille',
    relation: 'close_friend',
    city: 'Lunéville',
    sessionsPerWeek: 3,
    highlightNote: 'Ami proche ★ · Course EF, Blablarun & Marche active',
  },
  {
    id: 'marie',
    name: 'Marie L.',
    group: 'famille',
    relation: 'friend',
    city: 'Nancy',
    sessionsPerWeek: 2,
    highlightNote: 'Reprise souple · Défi Coopératif Pierre à l’édifice',
  },
  {
    id: 'william',
    name: 'William M.',
    group: 'famille',
    relation: 'friend',
    city: 'Lunéville',
    sessionsPerWeek: 3,
    highlightNote: 'Course 10 km & Vélo · Défi Caps Croisés avec Axel',
  },
  {
    id: 'samuel',
    name: 'Samuel M.',
    group: 'famille',
    relation: 'friend',
    city: 'Nancy',
    sessionsPerWeek: 2,
    highlightNote: 'Maintien hebdomadaire · Fiches EF',
  },
  {
    id: 'vincent',
    name: 'Vincent D.',
    group: 'famille',
    relation: 'friend',
    city: 'Lunéville',
    sessionsPerWeek: 2,
    highlightNote: 'Vélo & Marche active',
  },
  {
    id: 'gerome',
    name: 'Gérôme R.',
    group: 'famille',
    relation: 'friend',
    city: 'Nancy',
    sessionsPerWeek: 2,
    highlightNote: 'Natation & Renforcement',
  },
  {
    id: 'matis',
    name: 'Matis B.',
    group: 'famille',
    relation: 'friend',
    city: 'Lunéville',
    sessionsPerWeek: 3,
    highlightNote: 'Frère de Prisca · Duo Caps Croisés & Bingo',
  },
  {
    id: 'florian',
    name: 'Florian B.',
    group: 'famille',
    relation: 'friend',
    city: 'Lunéville',
    sessionsPerWeek: 2,
    highlightNote: 'Frère de Prisca · Foot & Course EF',
  },
  {
    id: 'oceane',
    name: 'Océane T.',
    group: 'famille',
    relation: 'friend',
    city: 'Lunéville',
    sessionsPerWeek: 2,
    highlightNote: 'En duo avec Matis · Marche & EF',
  },
  {
    id: 'mathieu',
    name: 'Mathieu L.',
    group: 'famille',
    relation: 'friend',
    city: 'Nancy',
    sessionsPerWeek: 2,
    highlightNote: 'Frère de Marie · Sorties Pépinière',
  },
  {
    id: 'maellia',
    name: 'Maëllia M.',
    group: 'famille',
    relation: 'friend',
    city: 'Nancy',
    sessionsPerWeek: 3,
    highlightNote: 'Sœur d’Axel · Équipe 2v2 & Renforcement',
  },
  {
    id: 'stephane',
    name: 'Stéphane G.',
    group: 'collegues',
    relation: 'close_friend',
    city: 'Nancy',
    sessionsPerWeek: 2,
    highlightNote: 'Ami proche ★ · Collègue, créneaux Pause midi & Plan B',
  },
  {
    id: 'thomas',
    name: 'Thomas P.',
    group: 'collegues',
    relation: 'friend',
    city: 'Nancy',
    sessionsPerWeek: 2,
    highlightNote: 'Collègue · Course après le travail',
  },
  {
    id: 'maxime',
    name: 'Maxime C.',
    group: 'collegues',
    relation: 'friend',
    city: 'Nancy',
    sessionsPerWeek: 2,
    highlightNote: 'Collègue · VTT & Renforcement maison',
  },
];

export function createInitialRoutineSlots(): RoutineSlot[] {
  return [
    {
      id: 'rt-axel-1',
      personaId: 'axel',
      planningMode: 'fixed_day',
      dayLabel: 'Lundi',
      timeCue: 'after_work',
      sportId: 'strength',
      sportLabel: 'Renforcement musculaire',
      title: 'Renfo Haut du corps & Tractions',
      tag: 'Haut du corps',
      plannedMinutes: 30,
      plannedKm: 0,
      plannedElevationM: 0,
      socialContext: 'solo',
      planBDescription: 'Mardi midi · 20 min gainage + tractions élastiques maison',
    },
    {
      id: 'rt-axel-2',
      personaId: 'axel',
      planningMode: 'fixed_day',
      dayLabel: 'Mercredi',
      timeCue: 'fixed_time',
      fixedTime: '18:30',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Blablarun Lunéville (EF)',
      tag: 'Blablarun / Sortie sociale',
      plannedMinutes: 45,
      plannedKm: 7,
      plannedElevationM: 0,
      socialContext: 'group',
      planBDescription: 'Jeudi matin · Footing EF 30 min en solo (4,5 km)',
    },
    {
      id: 'rt-axel-3',
      personaId: 'axel',
      planningMode: 'fixed_day',
      dayLabel: 'Vendredi',
      timeCue: 'after_work',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Fractionné court progressif',
      tag: 'Fractionné',
      plannedMinutes: 40,
      plannedKm: 7.5,
      plannedElevationM: 0,
      socialContext: 'solo',
      planBDescription: 'Samedi matin · Passé en EF souple 30 min',
    },
    {
      id: 'rt-axel-4',
      personaId: 'axel',
      planningMode: 'floating_bank',
      dayLabel: 'Dimanche (souple)',
      timeCue: 'morning',
      sportId: 'trail',
      sportLabel: 'Trail',
      title: 'Sortie nature Forêt de Mondon',
      tag: 'Côtes / D+',
      plannedMinutes: 65,
      plannedKm: 10,
      plannedElevationM: 280,
      socialContext: 'duo',
      planBDescription: 'Dimanche après-midi · Marche active 45 min avec Prisca',
    },
    {
      id: 'rt-prisca-1',
      personaId: 'prisca',
      planningMode: 'fixed_day',
      dayLabel: 'Mardi',
      timeCue: 'after_work',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Course EF régulière',
      tag: 'EF',
      plannedMinutes: 40,
      plannedKm: 5.5,
      plannedElevationM: 0,
      socialContext: 'solo',
      planBDescription: 'Jeudi soir · 25 min EF ou Marche active',
    },
    {
      id: 'rt-prisca-2',
      personaId: 'prisca',
      planningMode: 'fixed_day',
      dayLabel: 'Mercredi',
      timeCue: 'fixed_time',
      fixedTime: '18:30',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Blablarun Lunéville',
      tag: 'Blablarun / Sortie sociale',
      plannedMinutes: 45,
      plannedKm: 6,
      plannedElevationM: 0,
      socialContext: 'group',
      planBDescription: 'Vendredi soir · Sortie courte 30 min avec Axel',
    },
    {
      id: 'rt-prisca-3',
      personaId: 'prisca',
      planningMode: 'floating_bank',
      dayLabel: 'Week-end (banque)',
      timeCue: 'flexible',
      sportId: 'walking',
      sportLabel: 'Marche active / Rando',
      title: 'Marche active & Mobilité',
      tag: 'Marche active',
      plannedMinutes: 35,
      plannedKm: 3.8,
      plannedElevationM: 0,
      socialContext: 'duo',
      planBDescription: '20 min mobilité + gainage salon',
    },
    {
      id: 'rt-stephane-1',
      personaId: 'stephane',
      planningMode: 'fixed_day',
      dayLabel: 'Mardi',
      timeCue: 'after_work',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Footing décompression',
      tag: 'EF',
      plannedMinutes: 40,
      plannedKm: 6,
      plannedElevationM: 0,
      socialContext: 'solo',
      planBDescription: 'Jeudi pause midi · 25 min EF autour du bureau (3,5 km)',
    },
    {
      id: 'rt-stephane-2',
      personaId: 'stephane',
      planningMode: 'floating_bank',
      dayLabel: 'Samedi (banque)',
      timeCue: 'morning',
      sportId: 'strength',
      sportLabel: 'Renforcement musculaire',
      title: 'Full body & Core maison',
      tag: 'Full body',
      plannedMinutes: 30,
      plannedKm: 0,
      plannedElevationM: 0,
      socialContext: 'solo',
      planBDescription: 'Dimanche soir · 15 min gainage express',
    },
  ];
}

export function createInitialGoals(): GoalRecord[] {
  return [
    {
      id: 'goal-axel-reg',
      personaId: 'axel',
      category: 'regularity',
      title: 'Tenir 4 séances par semaine (Semaine-Type sans plafond)',
      currentValue: 13,
      targetValue: 16,
      unit: 'séances / mois',
      deadlineMode: 'flexible_period',
      deadlineLabel: 'Ce mois-ci (S1–S4)',
      visibility: 'friends',
      historyPoints: [
        { label: 'J0', value: 5 },
        { label: 'J14', value: 7 },
        { label: 'J28', value: 9 },
      ],
    },
    {
      id: 'goal-axel-pullups',
      personaId: 'axel',
      category: 'sport_cap',
      title: 'Passer 3 tractions strictes',
      currentValue: 2,
      targetValue: 3,
      unit: 'tractions',
      deadlineMode: 'exact_date',
      deadlineLabel: 'Échéance · Fin février',
      visibility: 'close_friends',
      historyPoints: [
        { label: 'J0', value: 0 },
        { label: 'J14', value: 1 },
        { label: 'J28', value: 2 },
      ],
    },
    {
      id: 'goal-axel-10k',
      personaId: 'axel',
      category: 'sport_cap',
      title: 'Courir 10 km en aisance respiratoire',
      currentValue: 8,
      targetValue: 10,
      unit: 'km',
      deadlineMode: 'flexible_period',
      deadlineLabel: 'D’ici 3 mois',
      visibility: 'friends',
      historyPoints: [
        { label: 'J0', value: 5 },
        { label: 'J14', value: 7 },
        { label: 'J28', value: 8 },
      ],
    },
    {
      id: 'goal-axel-stairs',
      personaId: 'axel',
      category: 'wellbeing',
      title: 'Monter 3 étages d’escaliers sans être essoufflé',
      currentValue: 8,
      targetValue: 10,
      unit: '/ 10',
      deadlineMode: 'free',
      deadlineLabel: 'À mon rythme',
      visibility: 'private',
      historyPoints: [
        { label: 'J0', value: 4 },
        { label: 'J14', value: 6 },
        { label: 'J28', value: 8 },
      ],
    },
    {
      id: 'goal-prisca-reg',
      personaId: 'prisca',
      category: 'regularity',
      title: 'Tenir 2 à 3 séances par semaine malgré la fatigue du soir',
      currentValue: 9,
      targetValue: 12,
      unit: 'séances / mois',
      deadlineMode: 'flexible_period',
      deadlineLabel: 'Ce mois-ci',
      visibility: 'close_friends',
      historyPoints: [
        { label: 'J0', value: 4 },
        { label: 'J14', value: 6 },
        { label: 'J28', value: 8 },
      ],
    },
    {
      id: 'goal-prisca-loop',
      personaId: 'prisca',
      category: 'wellbeing',
      title: 'Finir ma boucle de 6 km avec aisance respiratoire',
      currentValue: 7,
      targetValue: 10,
      unit: '/ 10',
      deadlineMode: 'free',
      deadlineLabel: 'À mon rythme',
      visibility: 'private',
      historyPoints: [
        { label: 'J0', value: 4 },
        { label: 'J14', value: 6 },
        { label: 'J28', value: 7 },
      ],
    },
    {
      id: 'goal-stephane-reg',
      personaId: 'stephane',
      category: 'regularity',
      title: 'Maintenir 2 séances/semaine grâce au Plan B pause midi',
      currentValue: 6,
      targetValue: 8,
      unit: 'séances / mois',
      deadlineMode: 'flexible_period',
      deadlineLabel: 'Ce mois-ci',
      visibility: 'friends',
      historyPoints: [
        { label: 'J0', value: 3 },
        { label: 'J14', value: 6 },
        { label: 'J28', value: 8 },
      ],
    },
    {
      id: 'goal-stephane-energy',
      personaId: 'stephane',
      category: 'wellbeing',
      title: 'Finir ma journée de travail avec encore de l’énergie',
      currentValue: 7,
      targetValue: 10,
      unit: '/ 10',
      deadlineMode: 'free',
      deadlineLabel: 'À mon rythme',
      visibility: 'private',
      historyPoints: [
        { label: 'J0', value: 4 },
        { label: 'J14', value: 6 },
        { label: 'J28', value: 7 },
      ],
    },
  ];
}

export function createInitialBodyMetrics(): Record<ActivePersonaId, BodyMetricsTrack> {
  return {
    axel: {
      showPrivateMetrics: false,
      weightKg: [
        { label: 'J0', value: 78.4 },
        { label: 'J14', value: 77.3 },
        { label: 'J28', value: 76.4 },
      ],
      waistCm: [
        { label: 'J0', value: 85 },
        { label: 'J14', value: 84 },
        { label: 'J28', value: 83 },
      ],
    },
    prisca: {
      showPrivateMetrics: false,
      weightKg: [],
      waistCm: [],
    },
    stephane: {
      showPrivateMetrics: false,
      weightKg: [],
      waistCm: [],
    },
  };
}

export function createInitialSessions(): SessionRecord[] {
  return [
    // ======================== AXEL — SEMAINES 1..3 (HISTOIRE H1) ========================
    {
      id: 'ax-s1-1',
      personaId: 'axel',
      weekIndex: 1,
      dayLabel: 'Lun S1',
      timeCueLabel: 'Après le travail',
      sportId: 'strength',
      sportLabel: 'Renforcement musculaire',
      title: 'Renfo Haut du corps',
      tag: 'Haut du corps',
      socialContext: 'solo',
      plannedMinutes: 30,
      plannedKm: 0,
      plannedElevationM: 0,
      planBDescription: '20 min gainage maison',
      guideId: 'strength',
      status: 'completed_as_planned',
      inInitialContract: true,
      obstacle: 'none',
      actualMinutes: 30,
      actualKm: 0,
      actualElevationM: 0,
      feelingScale: 3,
    },
    {
      id: 'ax-s1-2',
      personaId: 'axel',
      weekIndex: 1,
      dayLabel: 'Mer S1',
      timeCueLabel: '18:30',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Blablarun Lunéville',
      tag: 'Blablarun / Sortie sociale',
      socialContext: 'group',
      plannedMinutes: 45,
      plannedKm: 7,
      plannedElevationM: 0,
      planBDescription: 'Jeudi matin 30 min EF',
      guideId: 'blablarun',
      status: 'completed_as_planned',
      inInitialContract: true,
      obstacle: 'none',
      actualMinutes: 45,
      actualKm: 7,
      actualElevationM: 0,
      feelingScale: 4,
    },
    {
      id: 'ax-s1-3',
      personaId: 'axel',
      weekIndex: 1,
      dayLabel: 'Ven S1',
      timeCueLabel: 'Après le travail',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Fractionné court',
      tag: 'Fractionné',
      socialContext: 'solo',
      plannedMinutes: 40,
      plannedKm: 7.5,
      plannedElevationM: 0,
      planBDescription: 'Samedi matin EF 30 min',
      guideId: 'interval',
      status: 'cancelled',
      inInitialContract: true,
      obstacle: 'work_time',
      actualMinutes: 0,
      actualKm: 0,
      actualElevationM: 0,
    },
    {
      id: 'ax-s1-4',
      personaId: 'axel',
      weekIndex: 1,
      dayLabel: 'Dim S1',
      timeCueLabel: 'Matin',
      sportId: 'trail',
      sportLabel: 'Trail',
      title: 'Trail Forêt de Mondon',
      tag: 'Côtes / D+',
      socialContext: 'duo',
      plannedMinutes: 60,
      plannedKm: 9,
      plannedElevationM: 250,
      planBDescription: 'Marche active 45 min',
      guideId: 'long_run',
      status: 'completed_adapted',
      inInitialContract: true,
      obstacle: 'weather',
      adaptationType: 'reduced_duration',
      counterfactualChecked: true,
      actualMinutes: 40,
      actualKm: 6,
      actualElevationM: 120,
      feelingScale: 2,
    },
    {
      id: 'ax-s2-1',
      personaId: 'axel',
      weekIndex: 2,
      dayLabel: 'Lun S2',
      timeCueLabel: 'Après le travail',
      sportId: 'strength',
      sportLabel: 'Renforcement musculaire',
      title: 'Renfo Tractions & Core',
      tag: 'Haut du corps',
      socialContext: 'solo',
      plannedMinutes: 30,
      plannedKm: 0,
      plannedElevationM: 0,
      planBDescription: '20 min maison',
      guideId: 'strength',
      status: 'completed_plus',
      inInitialContract: true,
      obstacle: 'none',
      actualMinutes: 35,
      actualKm: 0,
      actualElevationM: 0,
      feelingScale: 4,
    },
    {
      id: 'ax-s2-2',
      personaId: 'axel',
      weekIndex: 2,
      dayLabel: 'Mer S2',
      timeCueLabel: '18:30',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Blablarun Lunéville',
      tag: 'Blablarun / Sortie sociale',
      socialContext: 'group',
      plannedMinutes: 45,
      plannedKm: 7,
      plannedElevationM: 0,
      planBDescription: 'Jeudi matin 30 min EF',
      guideId: 'blablarun',
      status: 'completed_as_planned',
      inInitialContract: true,
      obstacle: 'none',
      actualMinutes: 45,
      actualKm: 7,
      actualElevationM: 0,
      feelingScale: 4,
    },
    {
      id: 'ax-s2-3',
      personaId: 'axel',
      weekIndex: 2,
      dayLabel: 'Jeu S2 (Plan B)',
      timeCueLabel: 'Pause midi',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Plan de secours · EF 30 min',
      tag: 'EF',
      socialContext: 'solo',
      plannedMinutes: 40,
      plannedKm: 7,
      plannedElevationM: 0,
      planBDescription: '30 min EF souple',
      guideId: 'ef',
      status: 'completed_adapted',
      inInitialContract: true,
      obstacle: 'fatigue',
      adaptationType: 'plan_b',
      usedPlanB: true,
      rescheduledAt: '2026-11-12T12:15:00Z',
      counterfactualChecked: true,
      actualMinutes: 30,
      actualKm: 4.8,
      actualElevationM: 0,
      feelingScale: 3,
    },
    {
      id: 'ax-s2-4',
      personaId: 'axel',
      weekIndex: 2,
      dayLabel: 'Dim S2',
      timeCueLabel: 'Matin',
      sportId: 'trail',
      sportLabel: 'Trail',
      title: 'Sortie nature Mondon',
      tag: 'Sortie longue',
      socialContext: 'duo',
      plannedMinutes: 65,
      plannedKm: 10,
      plannedElevationM: 280,
      planBDescription: 'Marche active 45 min',
      guideId: 'long_run',
      status: 'completed_as_planned',
      inInitialContract: true,
      obstacle: 'none',
      actualMinutes: 65,
      actualKm: 10,
      actualElevationM: 280,
      feelingScale: 4,
    },
    {
      id: 'ax-s3-1',
      personaId: 'axel',
      weekIndex: 3,
      dayLabel: 'Lun S3',
      timeCueLabel: 'Après le travail',
      sportId: 'strength',
      sportLabel: 'Renforcement musculaire',
      title: 'Renfo Tractions',
      tag: 'Haut du corps',
      socialContext: 'solo',
      plannedMinutes: 30,
      plannedKm: 0,
      plannedElevationM: 0,
      planBDescription: '20 min maison',
      guideId: 'strength',
      status: 'completed_as_planned',
      inInitialContract: true,
      obstacle: 'none',
      actualMinutes: 30,
      actualKm: 0,
      actualElevationM: 0,
      feelingScale: 3,
    },
    {
      id: 'ax-s3-2',
      personaId: 'axel',
      weekIndex: 3,
      dayLabel: 'Mer S3',
      timeCueLabel: '18:30',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Blablarun Lunéville',
      tag: 'Blablarun / Sortie sociale',
      socialContext: 'group',
      plannedMinutes: 45,
      plannedKm: 7,
      plannedElevationM: 0,
      planBDescription: 'Jeudi matin 30 min EF',
      guideId: 'blablarun',
      status: 'completed_as_planned',
      inInitialContract: true,
      obstacle: 'none',
      actualMinutes: 45,
      actualKm: 7,
      actualElevationM: 0,
      feelingScale: 5,
    },
    {
      id: 'ax-s3-3',
      personaId: 'axel',
      weekIndex: 3,
      dayLabel: 'Ven S3',
      timeCueLabel: 'Après le travail',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Fractionné remplacé par EF',
      tag: 'EF',
      socialContext: 'solo',
      plannedMinutes: 40,
      plannedKm: 7,
      plannedElevationM: 0,
      planBDescription: '30 min EF souple',
      guideId: 'ef',
      status: 'completed_adapted',
      inInitialContract: true,
      obstacle: 'fatigue',
      adaptationType: 'switched_to_ef',
      counterfactualChecked: true,
      actualMinutes: 35,
      actualKm: 5.5,
      actualElevationM: 0,
      feelingScale: 3,
    },
    {
      id: 'ax-s3-4',
      personaId: 'axel',
      weekIndex: 3,
      dayLabel: 'Dim S3',
      timeCueLabel: 'Matin',
      sportId: 'trail',
      sportLabel: 'Trail',
      title: 'Repos choisi (gêne mollet)',
      tag: 'Souple',
      socialContext: 'solo',
      plannedMinutes: 60,
      plannedKm: 9,
      plannedElevationM: 220,
      planBDescription: 'Mobilité douce',
      guideId: 'progressivity',
      status: 'rest_decision',
      inInitialContract: true,
      obstacle: 'mild_discomfort',
      actualMinutes: 0,
      actualKm: 0,
      actualElevationM: 0,
    },
    {
      id: 'ax-s3-bonus',
      personaId: 'axel',
      weekIndex: 3,
      dayLabel: 'Sam S3 (Bonus)',
      timeCueLabel: 'Matin',
      sportId: 'walking',
      sportLabel: 'Marche active / Rando',
      title: 'Balade récup canal de la Marne',
      tag: 'Balade / Récup',
      socialContext: 'duo',
      plannedMinutes: 40,
      plannedKm: 4.2,
      plannedElevationM: 0,
      planBDescription: 'Sortie libre',
      guideId: 'progressivity',
      status: 'completed_as_planned',
      isSpontaneousBonus: true,
      inInitialContract: false,
      obstacle: 'none',
      actualMinutes: 40,
      actualKm: 4.2,
      actualElevationM: 0,
      feelingScale: 4,
    },

    // ======================== AXEL — SEMAINE 4 EN COURS ========================
    {
      id: 'ax-s4-1',
      personaId: 'axel',
      weekIndex: 4,
      dayLabel: 'Lundi',
      timeCueLabel: 'Après le travail',
      sportId: 'strength',
      sportLabel: 'Renforcement musculaire',
      title: 'Renfo Tractions (2/3 réussies)',
      tag: 'Haut du corps',
      socialContext: 'solo',
      plannedMinutes: 30,
      plannedKm: 0,
      plannedElevationM: 0,
      planBDescription: '20 min gainage maison',
      guideId: 'strength',
      status: 'completed_as_planned',
      inInitialContract: true,
      obstacle: 'none',
      actualMinutes: 30,
      actualKm: 0,
      actualElevationM: 0,
      feelingScale: 4,
    },
    {
      id: 'ax-s4-2',
      personaId: 'axel',
      weekIndex: 4,
      dayLabel: 'Mardi (Plan B)',
      timeCueLabel: 'Pause midi',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'EF courte · Plan de secours',
      tag: 'EF',
      socialContext: 'solo',
      plannedMinutes: 40,
      plannedKm: 6.5,
      plannedElevationM: 0,
      planBDescription: '25 min EF pause midi',
      guideId: 'ef',
      status: 'completed_adapted',
      inInitialContract: true,
      obstacle: 'work_time',
      adaptationType: 'plan_b',
      usedPlanB: true,
      rescheduledAt: '2026-11-22T12:10:00Z',
      counterfactualChecked: false,
      actualMinutes: 25,
      actualKm: 4.1,
      actualElevationM: 0,
      feelingScale: 3,
    },
    {
      id: 'ax-s4-3',
      personaId: 'axel',
      weekIndex: 4,
      dayLabel: "Mercredi (Aujourd'hui)",
      timeCueLabel: '18:30 · Heure fixe',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Sortie collective Blablarun Lunéville',
      tag: 'Blablarun / Sortie sociale',
      socialContext: 'group',
      plannedMinutes: 45,
      plannedKm: 7,
      plannedElevationM: 0,
      planBDescription: 'Jeudi matin · Footing EF 30 min en solo (4,5 km)',
      guideId: 'blablarun',
      status: 'planned',
      isToday: true,
      inInitialContract: true,
      obstacle: 'none',
      actualMinutes: 0,
      actualKm: 0,
      actualElevationM: 0,
    },
    {
      id: 'ax-s4-4',
      personaId: 'axel',
      weekIndex: 4,
      dayLabel: 'Dimanche',
      timeCueLabel: 'Matin',
      sportId: 'trail',
      sportLabel: 'Trail',
      title: 'Sortie nature Forêt de Mondon (8 km)',
      tag: 'Côtes / D+',
      socialContext: 'duo',
      plannedMinutes: 65,
      plannedKm: 8,
      plannedElevationM: 280,
      planBDescription: 'Dimanche après-midi · Marche active 45 min avec Prisca',
      guideId: 'long_run',
      status: 'planned',
      inInitialContract: true,
      obstacle: 'none',
      actualMinutes: 0,
      actualKm: 0,
      actualElevationM: 0,
    },

    // ======================== PRISCA — SEMAINES 1..4 ========================
    {
      id: 'pr-s2-1',
      personaId: 'prisca',
      weekIndex: 2,
      dayLabel: 'Mar S2',
      timeCueLabel: 'Après le travail',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Course EF souple',
      tag: 'EF',
      socialContext: 'solo',
      plannedMinutes: 40,
      plannedKm: 5.5,
      plannedElevationM: 0,
      planBDescription: '25 min EF',
      guideId: 'ef',
      status: 'completed_adapted',
      inInitialContract: true,
      obstacle: 'fatigue',
      adaptationType: 'reduced_duration',
      counterfactualChecked: true,
      actualMinutes: 25,
      actualKm: 3.5,
      actualElevationM: 0,
      feelingScale: 2,
    },
    {
      id: 'pr-s3-1',
      personaId: 'prisca',
      weekIndex: 3,
      dayLabel: 'Mer S3',
      timeCueLabel: '18:30',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Blablarun Lunéville avec Axel',
      tag: 'Blablarun / Sortie sociale',
      socialContext: 'group',
      plannedMinutes: 45,
      plannedKm: 6,
      plannedElevationM: 0,
      planBDescription: 'Vendredi 30 min',
      guideId: 'blablarun',
      status: 'completed_as_planned',
      inInitialContract: true,
      obstacle: 'none',
      actualMinutes: 45,
      actualKm: 6,
      actualElevationM: 0,
      feelingScale: 4,
    },
    {
      id: 'pr-s4-1',
      personaId: 'prisca',
      weekIndex: 4,
      dayLabel: 'Lundi',
      timeCueLabel: 'Après le travail',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Sauvée après Coup de mou (25 min EF)',
      tag: 'EF',
      socialContext: 'solo',
      plannedMinutes: 40,
      plannedKm: 5.5,
      plannedElevationM: 0,
      planBDescription: '25 min EF + boost d’Axel',
      guideId: 'ef',
      status: 'completed_adapted',
      inInitialContract: true,
      obstacle: 'fatigue',
      adaptationType: 'reduced_duration',
      counterfactualChecked: true,
      actualMinutes: 25,
      actualKm: 3.6,
      actualElevationM: 0,
      feelingScale: 3,
    },
    {
      id: 'pr-s4-2',
      personaId: 'prisca',
      weekIndex: 4,
      dayLabel: "Mercredi (Aujourd'hui)",
      timeCueLabel: '18:30 · Heure fixe',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Blablarun Lunéville convivial',
      tag: 'Blablarun / Sortie sociale',
      socialContext: 'group',
      plannedMinutes: 45,
      plannedKm: 6,
      plannedElevationM: 0,
      planBDescription: 'Vendredi soir · Sortie courte 30 min avec Axel',
      guideId: 'blablarun',
      status: 'planned',
      isToday: true,
      inInitialContract: true,
      obstacle: 'none',
      actualMinutes: 0,
      actualKm: 0,
      actualElevationM: 0,
    },
    {
      id: 'pr-s4-3',
      personaId: 'prisca',
      weekIndex: 4,
      dayLabel: 'Week-end',
      timeCueLabel: 'Moment libre',
      sportId: 'walking',
      sportLabel: 'Marche active / Rando',
      title: 'Marche active canal avec Axel',
      tag: 'Marche active',
      socialContext: 'duo',
      plannedMinutes: 45,
      plannedKm: 4.5,
      plannedElevationM: 0,
      planBDescription: '20 min mobilité + gainage',
      guideId: 'progressivity',
      status: 'planned',
      inInitialContract: true,
      obstacle: 'none',
      actualMinutes: 0,
      actualKm: 0,
      actualElevationM: 0,
    },

    // ======================== STÉPHANE — SEMAINES 1..4 ========================
    {
      id: 'st-s3-1',
      personaId: 'stephane',
      weekIndex: 3,
      dayLabel: 'Jeu S3 (Plan B)',
      timeCueLabel: 'Pause midi',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Plan de secours · Footing 25 min',
      tag: 'EF',
      socialContext: 'solo',
      plannedMinutes: 40,
      plannedKm: 6,
      plannedElevationM: 0,
      planBDescription: 'Jeudi pause midi · 25 min EF autour du bureau',
      guideId: 'ef',
      status: 'completed_adapted',
      inInitialContract: true,
      obstacle: 'work_time',
      adaptationType: 'plan_b',
      usedPlanB: true,
      rescheduledAt: '2026-11-19T12:20:00Z',
      counterfactualChecked: true,
      actualMinutes: 25,
      actualKm: 3.7,
      actualElevationM: 0,
      feelingScale: 3,
    },
    {
      id: 'st-s3-2',
      personaId: 'stephane',
      weekIndex: 3,
      dayLabel: 'Sam S3',
      timeCueLabel: 'Matin',
      sportId: 'strength',
      sportLabel: 'Renforcement musculaire',
      title: 'Full body & Core maison',
      tag: 'Full body',
      socialContext: 'solo',
      plannedMinutes: 30,
      plannedKm: 0,
      plannedElevationM: 0,
      planBDescription: '15 min gainage express',
      guideId: 'strength',
      status: 'completed_as_planned',
      inInitialContract: true,
      obstacle: 'none',
      actualMinutes: 30,
      actualKm: 0,
      actualElevationM: 0,
      feelingScale: 3,
    },
    {
      id: 'st-s4-1',
      personaId: 'stephane',
      weekIndex: 4,
      dayLabel: "Mardi (Aujourd'hui)",
      timeCueLabel: 'Après le travail',
      sportId: 'running',
      sportLabel: 'Course à pied',
      title: 'Footing décompression 40 min',
      tag: 'EF',
      socialContext: 'solo',
      plannedMinutes: 40,
      plannedKm: 6,
      plannedElevationM: 0,
      planBDescription: 'Jeudi pause midi · 25 min EF autour du bureau (3,5 km)',
      guideId: 'ef',
      status: 'planned',
      isToday: true,
      inInitialContract: true,
      obstacle: 'none',
      actualMinutes: 0,
      actualKm: 0,
      actualElevationM: 0,
    },
    {
      id: 'st-s4-2',
      personaId: 'stephane',
      weekIndex: 4,
      dayLabel: 'Samedi',
      timeCueLabel: 'Matin',
      sportId: 'strength',
      sportLabel: 'Renforcement musculaire',
      title: 'Full body & Core maison',
      tag: 'Full body',
      socialContext: 'solo',
      plannedMinutes: 30,
      plannedKm: 0,
      plannedElevationM: 0,
      planBDescription: 'Dimanche soir · 15 min gainage express',
      guideId: 'strength',
      status: 'planned',
      inInitialContract: true,
      obstacle: 'none',
      actualMinutes: 0,
      actualKm: 0,
      actualElevationM: 0,
    },
  ];
}

export function createInitialSosAlerts(): SosAlertItem[] {
  return [
    {
      id: 'sos-prisca-1',
      senderName: 'Prisca B.',
      senderRole: 'Ami proche ★',
      timeLabel: 'Il y a 18 min',
      message: 'Grosse journée, zéro énergie pour sortir faire 45 min ce soir…',
      sessionTitle: 'Course EF · 40 min',
      boostedByMe: false,
    },
    {
      id: 'sos-stephane-1',
      senderName: 'Stéphane G.',
      senderRole: 'Ami proche ★ · Collègue',
      timeLabel: 'Hier soir',
      message: 'Réunion décalée à 18h30, j’hésite à tout annuler cette semaine.',
      sessionTitle: 'Footing décompression · 40 min',
      boostedByMe: false,
    },
  ];
}

export function findKnowledgeGuide(guideId: string): KnowledgeGuide {
  return KNOWLEDGE_GUIDES.find((g) => g.id === guideId) ?? KNOWLEDGE_GUIDES[0]!;
}
