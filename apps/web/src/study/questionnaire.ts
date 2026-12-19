/** Study questionnaires J0, J14, J28, J42+ and the pause form.
 * Reference wording: CDC V2 section 6.1 (Annexes C and D of Livrable 2).
 * The server checks every answer again (migration 0104). */

import { DAY_CONDITIONS } from '@myrte/domain';

export type QuestionnaireKind = 'initial' | 'mid' | 'final' | 'followup' | 'pause';

export interface StudyTargetGoal {
  id: string;
  category: 'sport_cap' | 'wellbeing';
  title: string;
  unit: string | null;
  current_value: number | null;
  target_value: number | null;
}
export interface StudyTargets {
  weekly_sessions: number | null;
  goals: StudyTargetGoal[];
}
export interface DueQuestionnaire {
  milestone: string;
  kind: QuestionnaireKind;
  available_until: string;
  can_defer: boolean;
  deferred: boolean;
}
export interface StudyOverview {
  enrollment: 'open' | 'closed' | 'full';
  notice_version: string;
  participating: boolean;
  withdrawn: boolean;
  due: DueQuestionnaire | null;
  completed: { milestone: string; kind: QuestionnaireKind; submitted_at: string }[];
  targets: StudyTargets | null;
}

const KINDS = ['initial', 'mid', 'final', 'followup', 'pause'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
const isNullableNumber = (value: unknown) => value === null || typeof value === 'number';

function isTargets(value: unknown): value is StudyTargets {
  return (
    isRecord(value) &&
    isNullableNumber(value.weekly_sessions) &&
    Array.isArray(value.goals) &&
    value.goals.every(
      (goal: unknown) =>
        isRecord(goal) &&
        typeof goal.id === 'string' &&
        ['sport_cap', 'wellbeing'].includes(String(goal.category)) &&
        typeof goal.title === 'string' &&
        (goal.unit === null || typeof goal.unit === 'string') &&
        isNullableNumber(goal.current_value) &&
        isNullableNumber(goal.target_value),
    )
  );
}
function isDue(value: unknown): value is DueQuestionnaire {
  return (
    isRecord(value) &&
    typeof value.milestone === 'string' &&
    KINDS.includes(String(value.kind)) &&
    typeof value.available_until === 'string' &&
    typeof value.can_defer === 'boolean' &&
    typeof value.deferred === 'boolean'
  );
}

export function requireStudyOverview(data: unknown): StudyOverview {
  if (
    !isRecord(data) ||
    !['open', 'closed', 'full'].includes(String(data.enrollment)) ||
    typeof data.notice_version !== 'string' ||
    typeof data.participating !== 'boolean' ||
    typeof data.withdrawn !== 'boolean' ||
    !(data.due === null || isDue(data.due)) ||
    !Array.isArray(data.completed) ||
    !data.completed.every(
      (row: unknown) =>
        isRecord(row) &&
        typeof row.milestone === 'string' &&
        KINDS.includes(String(row.kind)) &&
        typeof row.submitted_at === 'string',
    ) ||
    !(data.targets === null || isTargets(data.targets)) ||
    (data.participating && data.targets === null)
  )
    throw new Error('study_overview_unconfirmed');
  return data as unknown as StudyOverview;
}

export const QUESTIONNAIRE_LABEL: Record<QuestionnaireKind, { title: string; duration: string }> = {
  initial: { title: 'Questionnaire d’arrivée', duration: '4 à 5 minutes' },
  mid: { title: 'Point à deux semaines', duration: '4 à 5 minutes' },
  final: { title: 'Bilan des quatre semaines', duration: '5 à 8 minutes' },
  followup: { title: 'Point de suivi', duration: '4 à 5 minutes' },
  pause: { title: 'Après une pause', duration: '30 secondes' },
};

export const NEUTRAL_NOTE =
  'Il n’y a ni bonne ni mauvaise réponse : ce n’est pas vous qui êtes évalué(e), mais l’application Myrte. Merci de répondre simplement selon votre situation réelle.';

export type Option = { id: string; label: string };
/** Optional sentence, folded under a tap question. */
export type Note = { key: string; label: string };
type Base = { key: string; section: string; text: string; note?: Note };
export type Question =
  | (Base & {
      type: 'slider';
      min: number;
      max: number;
      low: string;
      high: string;
      /** Label of the "not used" answer, when the scale allows one. */
      unused?: string;
    })
  | (Base & { type: 'choice'; options: readonly Option[]; optional?: boolean })
  | (Base & { type: 'choices'; options: readonly Option[]; required?: boolean })
  | (Base & { type: 'yesno' })
  | (Base & { type: 'goal-value'; goal: StudyTargetGoal })
  | (Base & { type: 'goal-score'; goal: StudyTargetGoal; low: string; high: string })
  | (Base & { type: 'mechanism-scale'; row: Option })
  | (Base & { type: 'mechanism-effects'; row: Option });

export type Answers = Record<string, unknown>;

export const MECHANISMS: readonly Option[] = [
  { id: 'circle', label: 'Cercle d’amis et encouragements' },
  { id: 'support', label: 'Bouton Coup de mou' },
  { id: 'outings', label: 'Sorties locales par ville et rayon' },
  { id: 'challenges', label: 'Défis en binôme ou en équipe' },
  { id: 'community', label: 'Défi communautaire coopératif' },
];
export const EFFECTS: readonly Option[] = [
  { id: 'favorable', label: 'Favorable' },
  { id: 'neutral', label: 'Neutre' },
  { id: 'unfavorable', label: 'Défavorable' },
];
const FEATURES: readonly Option[] = [
  { id: 'week', label: 'Ma semaine et le planning' },
  { id: 'backup', label: 'Plan de secours et adaptation' },
  { id: 'review', label: 'Bilans et tendances' },
  { id: 'goals', label: 'Objectifs' },
  { id: 'circle', label: 'Cercle et encouragements' },
  { id: 'challenges', label: 'Défis' },
  { id: 'guides', label: 'Fiches repères' },
  { id: 'none', label: 'Rien de particulier' },
];
const FRICTION: readonly Option[] = [
  { id: 'entry', label: 'Noter mes séances' },
  { id: 'clarity', label: 'Comprendre les écrans' },
  { id: 'navigation', label: 'Trouver la bonne page' },
  { id: 'bugs', label: 'Lenteurs ou bugs' },
  { id: 'reminders', label: 'Rappels' },
  { id: 'social', label: 'Cercle ou défis' },
  { id: 'missing', label: 'Il manque une fonction' },
  { id: 'none', label: 'Rien de particulier' },
];

/** Local-only key: mechanisms the person says they used. The others are sent as
 * "unused" without asking about them one by one. */
export const USED_KEY = '_used';

const HABITS = 'Vos habitudes';
const agree = (key: string, text: string): Question => ({
  type: 'slider',
  section: HABITS,
  key,
  text,
  min: 1,
  max: 5,
  low: 'Pas du tout d’accord',
  high: 'Tout à fait d’accord',
});

const habits: Question[] = [
  agree(
    'a1',
    'J’ai l’habitude de planifier précisément mes jours et créneaux de sport à l’avance.',
  ),
  agree(
    'a2',
    'J’anticipe à l’avance une solution de secours quand j’ai un imprévu (travail, fatigue, météo).',
  ),
  agree(
    'a3',
    'Quand ma séance prévue saute, j’arrive facilement à la décaler ou à faire une séance plus courte plutôt que d’abandonner ma semaine.',
  ),
  agree(
    'a4',
    'Quand je rate une séance ou que je lève le pied, je culpabilise et j’ai l’impression d’avoir gâché ma semaine.',
  ),
  agree(
    'a5',
    'Je fais du sport parce que ça me fait du bien et que j’en ai envie, pas par contrainte.',
  ),
  agree(
    'a6',
    'Je me sens capable de tenir mon rythme sportif sur la durée, même les semaines chargées.',
  ),
  agree(
    'a7',
    'Je me sens entouré(e) et soutenu(e) par mes proches ou amis dans ma pratique sportive.',
  ),
];

const PROFILE = 'Pour vous situer';
const profile: Question[] = [
  {
    type: 'choice',
    section: PROFILE,
    key: 'age_band',
    text: 'Votre tranche d’âge',
    options: [
      { id: '18_24', label: '18 à 24 ans' },
      { id: '25_34', label: '25 à 34 ans' },
      { id: '35_44', label: '35 à 44 ans' },
      { id: '45_54', label: '45 à 54 ans' },
      { id: '55_plus', label: '55 ans et plus' },
    ],
  },
  {
    type: 'choice',
    section: PROFILE,
    key: 'gender',
    text: 'Vous êtes',
    options: [
      { id: 'woman', label: 'Une femme' },
      { id: 'man', label: 'Un homme' },
      { id: 'other', label: 'Autre' },
      { id: 'undisclosed', label: 'Je préfère ne pas répondre' },
    ],
  },
  {
    type: 'choice',
    section: PROFILE,
    key: 'situation',
    text: 'Votre situation avec le sport aujourd’hui',
    options: [
      { id: 'restarting', label: 'Je reprends après une pause' },
      { id: 'irregular', label: 'Je pratique de façon irrégulière' },
      { id: 'regular', label: 'Je pratique déjà régulièrement' },
    ],
  },
  {
    type: 'choice',
    section: PROFILE,
    key: 'rhythm',
    text: 'Votre rythme moyen ces 4 dernières semaines',
    options: [
      { id: '0', label: 'Aucune séance' },
      { id: '1', label: '1 par semaine' },
      { id: '2', label: '2 par semaine' },
      { id: '3_plus', label: '3 ou plus par semaine' },
    ],
  },
  {
    type: 'choices',
    section: PROFILE,
    key: 'obstacles',
    text: 'Qu’est-ce qui vous freine d’habitude ?',
    options: [
      { id: 'tired', label: 'Fatigue' },
      { id: 'work', label: 'Travail' },
      { id: 'time', label: 'Manque de temps' },
      { id: 'low_mood', label: 'Coup de mou' },
      { id: 'weather_or_body', label: 'Météo ou gêne passagère' },
    ],
  },
];

const TARGETS = 'Votre rythme et vos objectifs';
function targetQuestions(targets: StudyTargets): Question[] {
  const weekly = targets.weekly_sessions;
  return [
    {
      type: 'slider',
      section: TARGETS,
      key: 'b1',
      text:
        weekly === null
          ? 'Sur les 2 dernières semaines, avez-vous tenu le rythme que vous vouliez ?'
          : `Votre semaine-type prévoit ${weekly} séance${weekly > 1 ? 's' : ''}. Sur les 2 dernières semaines, avez-vous tenu ce rythme ?`,
      min: 1,
      max: 10,
      low: 'Pas du tout',
      high: 'Parfaitement',
    },
    ...targets.goals.flatMap((goal): Question[] =>
      goal.category === 'sport_cap'
        ? [
            ...(goal.target_value !== null
              ? [
                  {
                    type: 'goal-value',
                    section: TARGETS,
                    key: `value:${goal.id}`,
                    goal,
                    text: 'Votre niveau actuel',
                  } as const,
                ]
              : []),
            {
              type: 'goal-score',
              section: TARGETS,
              key: `score:${goal.id}`,
              goal,
              text: 'Où en êtes-vous vers ce cap ?',
              low: 'Encore loin',
              high: 'Atteint',
            },
          ]
        : [
            {
              type: 'goal-score',
              section: TARGETS,
              key: `score:${goal.id}`,
              goal,
              text: `« ${goal.title} »`,
              low: 'Pas du tout',
              high: 'Tout à fait',
            },
          ],
    ),
  ];
}

const APP = 'L’application';
const asList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
const usedMechanisms = (answers: Answers) =>
  MECHANISMS.filter((row) => asList(answers[USED_KEY]).includes(row.id));

function appQuestions(answers: Answers): Question[] {
  return [
    {
      type: 'slider',
      section: APP,
      key: 'c1',
      text: 'Noter vos séances vous demande du temps et de l’effort ?',
      min: 1,
      max: 5,
      low: 'Très léger',
      high: 'Trop lourd',
    },
    {
      type: 'slider',
      section: APP,
      key: 'c4',
      text: 'Avez-vous ressenti une pression ou un sentiment d’injustice dans l’application ?',
      min: 1,
      max: 5,
      low: 'Pas du tout',
      high: 'Beaucoup',
    },
    {
      type: 'slider',
      section: APP,
      key: 'c2a',
      text: 'Adapter, décaler, choisir le repos ou activer le plan de secours vous a été utile ?',
      min: 1,
      max: 5,
      low: 'Pas du tout',
      high: 'Tout à fait',
      unused: 'Je ne l’ai pas utilisé',
    },
    {
      type: 'slider',
      section: APP,
      key: 'c2b',
      text: 'Les fiches repères et « Le saviez-vous ? » étaient claires et utiles ?',
      min: 1,
      max: 5,
      low: 'Pas du tout',
      high: 'Tout à fait',
      unused: 'Je ne les ai pas consultées',
    },
    {
      type: 'choices',
      section: APP,
      key: USED_KEY,
      text: 'Quelles fonctions avez-vous utilisées ?',
      options: MECHANISMS,
    },
    ...usedMechanisms(answers).map((row): Question => ({
      type: 'mechanism-scale',
      section: APP,
      key: `c3:${row.id}`,
      row,
      text: row.label,
    })),
    {
      type: 'choices',
      section: APP,
      key: 'c5_helps',
      text: 'Qu’est-ce qui vous aide le plus ?',
      options: FEATURES,
    },
    {
      type: 'choices',
      section: APP,
      key: 'c5_blocks',
      text: 'Qu’est-ce qui bloque ?',
      options: FRICTION,
      note: { key: 'c5', label: 'Ajouter un mot' },
    },
  ];
}

const REVIEW = 'Votre bilan';
function finalQuestions(answers: Answers): Question[] {
  const used = usedMechanisms(answers);
  const list: Question[] = [
    {
      type: 'slider',
      section: REVIEW,
      key: 'd1',
      text: 'Myrte vous a-t-elle aidé(e) à être plus régulier, mieux organisé ou plus serein ?',
      min: 0,
      max: 10,
      low: 'Pas du tout',
      high: 'Énormément',
    },
    {
      type: 'choice',
      section: REVIEW,
      key: 'd2',
      text: 'Avez-vous rencontré un imprévu pendant ces 4 semaines ?',
      options: [
        { id: 'none', label: 'Aucun imprévu rencontré' },
        { id: 'kept', label: 'Oui, séance maintenue telle que prévue' },
        { id: 'adjusted', label: 'Oui, séance adaptée, décalée ou plan de secours activé' },
        { id: 'cancelled', label: 'Oui, séance annulée sans modification' },
      ],
    },
  ];
  if (typeof answers.d2 === 'string' && answers.d2 !== 'none')
    list.push({
      type: 'choices',
      section: REVIEW,
      key: 'd2_causes',
      text: 'Quel imprévu ?',
      // Même liste fermée que les conditions du jour de la séance (migration 0121).
      options: DAY_CONDITIONS.map((condition) => ({ id: condition.value, label: condition.label })),
      note: { key: 'd2_story', label: 'Raconter en une phrase' },
    });
  list.push({
    type: 'yesno',
    section: REVIEW,
    key: 'd3',
    text: 'Votre bilan ou les repères vous ont-ils amené à modifier quelque chose dans votre organisation ?',
  });
  if (answers.d3 === true)
    list.push({
      type: 'choices',
      section: REVIEW,
      key: 'd3_changes',
      text: 'Qu’avez-vous modifié ?',
      options: [
        { id: 'slot', label: 'Un créneau' },
        { id: 'backup', label: 'Un plan de secours' },
        { id: 'session_type', label: 'Un type de séance' },
        { id: 'other', label: 'Autre chose' },
      ],
      note: { key: 'd3_detail', label: 'Préciser' },
    });
  list.push(
    ...used.map((row): Question => ({
      type: 'mechanism-effects',
      section: REVIEW,
      key: `d4:${row.id}`,
      row,
      text: row.label,
    })),
  );
  if (used.length > 0)
    list.push({
      type: 'choices',
      section: REVIEW,
      key: 'd4_pressure',
      text: 'L’une de ces fonctions vous a-t-elle mis la pression ?',
      options: used,
    });
  list.push(
    {
      type: 'choice',
      section: REVIEW,
      key: 'd5_keep_feature',
      text: 'La fonction à garder absolument',
      options: FEATURES,
      optional: true,
      note: { key: 'd5_keep', label: 'Dire pourquoi' },
    },
    {
      type: 'choice',
      section: REVIEW,
      key: 'd5_improve_area',
      text: 'Ce qu’il faut améliorer en premier',
      options: FRICTION,
      optional: true,
      note: { key: 'd5_improve', label: 'Donner une idée' },
    },
  );
  return list;
}

const pause: Question[] = [
  {
    type: 'choices',
    section: 'Contents de vous revoir',
    key: 'e1',
    text: 'Que s’est-il passé pendant cette pause ?',
    required: true,
    options: [
      { id: 'time', label: 'Manque de temps ou imprévus' },
      { id: 'tired', label: 'Fatigue ou baisse de motivation' },
      { id: 'holidays', label: 'Vacances ou déplacement' },
      { id: 'body_rest', label: 'Gêne passagère ou besoin de repos' },
      { id: 'unlogged', label: 'Je bouge sans le noter ici' },
      { id: 'too_long', label: 'La saisie était trop longue ou contraignante' },
      { id: 'not_suitable', label: 'L’appli ne me convenait pas' },
    ],
    note: { key: 'e1_text', label: 'Ajouter un mot' },
  },
];

/** Every question, in order. Some depend on previous answers. */
export function questionnaireScreens(
  kind: QuestionnaireKind,
  targets: StudyTargets,
  answers: Answers,
): Question[] {
  switch (kind) {
    case 'pause':
      return pause;
    case 'initial':
      return [...profile, ...habits, ...targetQuestions(targets)];
    case 'final':
      return [
        ...habits,
        ...targetQuestions(targets),
        ...appQuestions(answers),
        ...finalQuestions(answers),
      ];
    default:
      return [...habits, ...targetQuestions(targets), ...appQuestions(answers)];
  }
}

/** A screen: one question, or a few related ones under a shared title. */
export interface Page {
  section: string;
  /** Shown above related questions; absent when the page holds one question. */
  title?: string;
  questions: Question[];
}

/** Related questions share a screen, a few at a time, so that the form stays short
 * without long lists. */
function groupOf(question: Question): { id: string; title: string; size: number } | null {
  const key = question.key;
  const pick = (id: string, title: string, size = 3) => ({ id, title, size });
  if (key === 'age_band' || key === 'gender') return pick('who', 'Pour vous situer');
  if (key === 'situation' || key === 'rhythm') return pick('practice', 'Votre pratique');
  if (key === 'a1' || key === 'a2') return pick('org', 'Votre organisation');
  if (key === 'a3' || key === 'a4') return pick('slip', 'Quand une séance saute');
  if (key === 'a5' || key === 'a6' || key === 'a7') return pick('motive', 'Votre motivation');
  if (question.type === 'goal-value' || question.type === 'goal-score')
    return question.goal.category === 'sport_cap'
      ? pick(`goal:${question.goal.id}`, `« ${question.goal.title} »`)
      : pick('wellbeing', 'Vos repères sur 10, ces 2 dernières semaines');
  if (key === 'c1' || key === 'c4') return pick('feel', 'Votre ressenti avec Myrte');
  if (key === 'c2a' || key === 'c2b') return pick('tools', 'Les outils de Myrte');
  if (question.type === 'mechanism-scale')
    return pick('c3', 'Cela vous a-t-il donné envie de bouger ?');
  if (key === 'c5_helps' || key === 'c5_blocks') return pick('c5', 'Ce qui aide, ce qui bloque');
  if (key === 'd2' || key === 'd2_causes') return pick('d2', 'Les imprévus');
  if (key === 'd3' || key === 'd3_changes') return pick('d3', 'Vos ajustements');
  if (question.type === 'mechanism-effects') return pick('d4', 'Quel effet pour vous ?', 2);
  return null;
}

export function questionnairePages(
  kind: QuestionnaireKind,
  targets: StudyTargets,
  answers: Answers,
): Page[] {
  const pages: Page[] = [];
  let open: { id: string; size: number } | null = null;
  for (const question of questionnaireScreens(kind, targets, answers)) {
    const group = groupOf(question);
    const last = pages[pages.length - 1];
    if (group && last && open?.id === group.id && last.questions.length < open.size) {
      last.questions.push(question);
      continue;
    }
    open = group;
    pages.push({
      section: question.section,
      ...(group ? { title: group.title } : {}),
      questions: [question],
    });
  }
  return pages;
}

export const answerMap = (value: unknown): Record<string, unknown> =>
  isRecord(value) ? value : {};

/** Reads the answer of one screen, wherever it is stored. */
export function readAnswer(question: Question, answers: Answers): unknown {
  switch (question.type) {
    case 'goal-value':
      return answerMap(answers.goal_values)[question.goal.id];
    case 'goal-score':
      return answerMap(answers.goal_scores)[question.goal.id];
    case 'mechanism-scale':
      return answerMap(answers.c3)[question.row.id];
    default:
      return answers[question.key];
  }
}

export function writeAnswer(question: Question, answers: Answers, value: unknown): Answers {
  const inMap = (key: string, id: string) => ({
    ...answers,
    [key]: { ...answerMap(answers[key]), [id]: value },
  });
  switch (question.type) {
    case 'goal-value':
      return inMap('goal_values', question.goal.id);
    case 'goal-score':
      return inMap('goal_scores', question.goal.id);
    case 'mechanism-scale':
      return inMap('c3', question.row.id);
    default:
      return { ...answers, [question.key]: value };
  }
}

export function isAnswered(question: Question, answers: Answers): boolean {
  const value = readAnswer(question, answers);
  switch (question.type) {
    case 'slider':
      return typeof value === 'number' || (value === 'unused' && Boolean(question.unused));
    case 'goal-score':
    case 'mechanism-scale':
    case 'goal-value':
      return typeof value === 'number';
    case 'choice':
      return typeof value === 'string';
    case 'choices':
      return asList(value).length > 0;
    case 'yesno':
      return typeof value === 'boolean';
    case 'mechanism-effects':
      return ['d4a', 'd4b'].every(
        (key) => typeof answerMap(answers[key])[question.row.id] === 'string',
      );
  }
}

/** Can the person move on without answering this screen? */
export function isOptional(question: Question): boolean {
  if (question.type === 'choices') return !question.required;
  if (question.type === 'choice') return Boolean(question.optional);
  return question.type === 'goal-value';
}

/** Keeps only what the current form shows: a hidden or empty answer is never sent. */
export function buildAnswers(
  kind: QuestionnaireKind,
  targets: StudyTargets,
  answers: Answers,
): Answers {
  const out: Answers = {};
  const used = usedMechanisms(answers).map((row) => row.id);
  const perMechanism = (key: string) =>
    Object.fromEntries(
      MECHANISMS.map((row) => [
        row.id,
        used.includes(row.id) ? answerMap(answers[key])[row.id] : 'unused',
      ]),
    );
  for (const question of questionnaireScreens(kind, targets, answers)) {
    if (question.key === USED_KEY) {
      out.c3 = perMechanism('c3');
      if (kind === 'final')
        Object.assign(out, {
          d4a: perMechanism('d4a'),
          d4b: perMechanism('d4b'),
          d4_pressure: [],
        });
    } else if (question.type === 'goal-value' || question.type === 'goal-score') {
      const key = question.type === 'goal-value' ? 'goal_values' : 'goal_scores';
      const value = readAnswer(question, answers);
      if (typeof value === 'number')
        out[key] = { ...answerMap(out[key]), [question.goal.id]: value };
    } else if (question.type === 'choices') {
      // A pressure answer about a function no longer marked as used is dropped.
      out[question.key] = asList(answers[question.key]).filter((id) =>
        question.options.some((option) => option.id === id),
      );
    } else if (question.type !== 'mechanism-scale' && question.type !== 'mechanism-effects') {
      if (answers[question.key] !== undefined) out[question.key] = answers[question.key];
    }
    if (question.note) {
      const text = String(answers[question.note.key] ?? '').trim();
      if (text) out[question.note.key] = text.slice(0, 400);
    }
  }
  return out;
}

/** Slider bounds around a sport goal: wide enough to exceed it, with round steps. */
export function goalSliderRange(goal: StudyTargetGoal): { max: number; step: number } {
  const top = Math.max(goal.target_value ?? 0, goal.current_value ?? 0) * 1.25;
  const raw = top / 50;
  const step = [0.1, 0.25, 0.5, 1, 2, 5, 10, 25, 50, 100, 250, 500, 1000].find((s) => s >= raw);
  // A count such as "3 tractions" never moves by fractions.
  const whole = /km|kg|heure|^h$/i.test(goal.unit ?? '')
    ? (step ?? 2000)
    : Math.max(1, step ?? 2000);
  return { max: Number((Math.ceil(top / whole) * whole).toFixed(2)), step: whole };
}

export function formatStudyDay(value: string): string {
  return new Date(`${value}T12:00:00`).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}
