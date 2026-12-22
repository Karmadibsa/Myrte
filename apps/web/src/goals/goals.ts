/** Goals shown in the Objectifs screen (CDC V2 section 2). */
import type {
  FriendGoal,
  GoalCategory,
  GoalFlexiblePeriod,
  GoalInput,
  GoalRow,
  GoalVisibility,
} from '@myrte/database';

export const MAX_ACTIVE_GOALS = 6;

export const GOAL_CATEGORIES: readonly { id: GoalCategory; label: string; hint: string }[] = [
  { id: 'regularity', label: 'Régularité', hint: 'Tenir un rythme qui vous va.' },
  { id: 'sport_cap', label: 'Cap sportif', hint: 'Une distance, une durée, des répétitions.' },
  { id: 'wellbeing', label: 'Bien-être sur 10', hint: 'Un moment concret de votre quotidien.' },
];

export const GOAL_IDEAS: Record<GoalCategory, readonly { title: string; unit?: string }[]> = {
  regularity: [
    { title: 'Tenir 2 séances par semaine', unit: 'séances' },
    { title: 'Faire 12 séances ce mois-ci', unit: 'séances' },
    { title: 'Bouger 3 heures par semaine', unit: 'heures' },
    { title: 'Garder une séance de renforcement par semaine', unit: 'séances' },
  ],
  sport_cap: [
    { title: 'Courir 10 km en une sortie', unit: 'km' },
    { title: 'Passer 3 tractions', unit: 'tractions' },
    { title: 'Nager 1 000 m', unit: 'm' },
  ],
  wellbeing: [
    { title: 'Monter plusieurs étages sans être essoufflé' },
    { title: 'Jouer avec mon enfant sans fatiguer' },
    { title: 'Finir ma journée de travail avec encore de l’énergie' },
  ],
};

/**
 * Idées de régularité avant le questionnaire d'arrivée : aucun nombre de séances, car la
 * question B1 en demande un juste après et un exemple chiffré l'influencerait.
 */
export const RHYTHM_IDEAS: readonly { title: string }[] = [
  { title: 'Garder un rythme qui me convient' },
  { title: 'Bouger même les semaines chargées' },
];

/** Idées de cap par sport (CDC V2 §2) : montrées seulement une fois le sport choisi. */
export const SPORT_IDEAS: readonly {
  sport: string;
  ideas: readonly { title: string; unit: string }[];
}[] = [
  {
    sport: 'Course',
    ideas: [
      { title: 'Courir 5 km en une sortie', unit: 'km' },
      { title: 'Courir 10 km en une sortie', unit: 'km' },
      { title: 'Cumuler 40 km ce mois-ci', unit: 'km' },
    ],
  },
  {
    sport: 'Trail',
    ideas: [
      { title: 'Boucler une sortie de 12 km et 400 m de D+', unit: 'km' },
      { title: 'Cumuler 1 000 m de D+ ce mois-ci', unit: 'm D+' },
    ],
  },
  {
    sport: 'Vélo',
    ideas: [
      { title: 'Faire une sortie de 50 km', unit: 'km' },
      { title: 'Cumuler 200 km ce mois-ci', unit: 'km' },
      { title: 'Cumuler 1 500 m de D+ ce mois-ci', unit: 'm D+' },
    ],
  },
  {
    sport: 'Natation',
    ideas: [
      { title: 'Nager 1 000 m en une séance', unit: 'm' },
      { title: 'Nager 20 longueurs sans pause', unit: 'longueurs' },
    ],
  },
  {
    sport: 'Marche',
    ideas: [
      { title: 'Faire une randonnée de 12 km', unit: 'km' },
      { title: 'Marcher 3 fois par semaine', unit: 'marches' },
    ],
  },
  {
    sport: 'Renforcement',
    ideas: [
      { title: 'Passer 3 tractions', unit: 'tractions' },
      { title: 'Faire 25 pompes', unit: 'pompes' },
      { title: 'Tenir 2 min de gainage', unit: 'min' },
    ],
  },
];

export const GOAL_VISIBILITIES: readonly { id: GoalVisibility; label: string }[] = [
  { id: 'private', label: 'Privé' },
  { id: 'close_friends', label: 'Amis proches' },
  { id: 'friends', label: 'Tous mes amis' },
];

export const FLEXIBLE_PERIODS: readonly { id: GoalFlexiblePeriod; label: string }[] = [
  { id: 'this_month', label: 'Ce mois-ci' },
  { id: 'three_months', label: 'D’ici 3 mois' },
  { id: 'six_months', label: 'D’ici 6 mois' },
  { id: 'this_summer', label: 'Cet été' },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
const isNullableNumber = (value: unknown) =>
  value === null || (typeof value === 'number' && Number.isFinite(value));
const isNullableText = (value: unknown) => value === null || typeof value === 'string';

function isGoal(value: unknown): value is GoalRow {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    GOAL_CATEGORIES.some((category) => category.id === value.category) &&
    typeof value.title === 'string' &&
    isNullableText(value.unit) &&
    isNullableNumber(value.start_value) &&
    isNullableNumber(value.current_value) &&
    isNullableNumber(value.target_value) &&
    ['own_pace', 'flexible_period', 'fixed_date'].includes(String(value.deadline_mode)) &&
    isNullableText(value.flexible_period) &&
    isNullableText(value.due_on) &&
    ['active', 'achieved', 'archived'].includes(String(value.status)) &&
    GOAL_VISIBILITIES.some((item) => item.id === value.visibility) &&
    Array.isArray(value.entries) &&
    value.entries.every(
      (entry: unknown) =>
        isRecord(entry) && typeof entry.value === 'number' && typeof entry.recorded_on === 'string',
    )
  );
}

/** A malformed server answer is an error, never an empty list of goals. */
export function requireGoals(data: unknown): GoalRow[] {
  if (!Array.isArray(data) || !data.every(isGoal)) throw new Error('goals_read_unconfirmed');
  return data;
}

export function requireFriendGoals(data: unknown): FriendGoal[] {
  const valid = (value: unknown) =>
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    GOAL_CATEGORIES.some((category) => category.id === value.category) &&
    isNullableText(value.unit) &&
    isNullableNumber(value.current_value) &&
    isNullableNumber(value.target_value) &&
    (value.status === 'active' || value.status === 'achieved');
  if (!Array.isArray(data) || !data.every(valid)) throw new Error('friend_goals_unconfirmed');
  return data as FriendGoal[];
}

/** La saisie de départ quand on modifie un objectif. */
export const draftFromGoal = (goal: GoalRow): GoalDraft => ({
  category: goal.category,
  title: goal.title,
  unit: goal.unit ?? '',
  current: '',
  target: goal.target_value === null ? '' : String(goal.target_value).replace('.', ','),
  deadlineMode: goal.deadline_mode,
  flexiblePeriod: goal.flexible_period,
  dueOn: goal.due_on ?? '',
});

/** Reads "7,5" or "7.5"; returns undefined when the text is not a usable number. */
export function parseGoalNumber(text: string): number | null | undefined {
  const value = text.trim().replace(/\s/g, '').replace(',', '.');
  if (!value) return null;
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(value)) return undefined;
  const number = Number(value);
  return number <= 100000 ? number : undefined;
}

export interface GoalDraft {
  category: GoalCategory;
  title: string;
  unit: string;
  current: string;
  target: string;
  deadlineMode: 'own_pace' | 'flexible_period' | 'fixed_date';
  flexiblePeriod: GoalFlexiblePeriod | null;
  dueOn: string;
}

export const emptyGoalDraft: GoalDraft = {
  category: 'regularity',
  title: '',
  unit: '',
  current: '',
  target: '',
  deadlineMode: 'own_pace',
  flexiblePeriod: null,
  dueOn: '',
};

export function readGoalDraft(
  draft: GoalDraft,
): { input: Required<GoalInput>; error: null } | { input: null; error: string } {
  const fail = (error: string) => ({ input: null, error });
  const title = draft.title.trim();
  if (title.length < 3 || title.length > 120)
    return fail('Décrivez votre objectif en quelques mots (3 à 120 caractères).');
  const current = parseGoalNumber(draft.current);
  const target = draft.category === 'wellbeing' ? 10 : parseGoalNumber(draft.target);
  if (current === undefined)
    return fail('« Où vous en êtes » doit être un nombre, par exemple 6,5.');
  if (target === undefined || target === 0)
    return fail('« Où vous voulez aller » doit être un nombre plus grand que 0.');
  if (draft.category === 'wellbeing' && current !== null && (current < 1 || current > 10))
    return fail('Votre repère se note de 1 à 10.');
  if (draft.deadlineMode === 'flexible_period' && !draft.flexiblePeriod)
    return fail('Choisissez une période, ou gardez « Sans date limite ».');
  if (draft.deadlineMode === 'fixed_date' && !/^\d{4}-\d{2}-\d{2}$/.test(draft.dueOn))
    return fail('Choisissez une date, ou gardez « Sans date limite ».');
  return {
    input: {
      category: draft.category,
      title,
      unit: draft.category === 'wellbeing' ? null : draft.unit.trim().slice(0, 20) || null,
      currentValue: current,
      targetValue: target,
      deadlineMode: draft.deadlineMode,
      flexiblePeriod: draft.deadlineMode === 'flexible_period' ? draft.flexiblePeriod : null,
      dueOn: draft.deadlineMode === 'fixed_date' ? draft.dueOn : null,
    },
    error: null,
  };
}

/** 0 to 100, or null when there is nothing honest to display. */
export function goalProgress(goal: Pick<GoalRow, 'current_value' | 'target_value'>): number | null {
  if (goal.current_value === null || !goal.target_value) return null;
  return Math.round(Math.min(1, Math.max(0, goal.current_value / goal.target_value)) * 100);
}

export function formatGoalValue(value: number, unit: string | null): string {
  const text = value.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  return unit ? `${text} ${unit}` : text;
}

export function goalDeadlineLabel(
  goal: Pick<GoalRow, 'deadline_mode' | 'flexible_period' | 'due_on'>,
): string {
  if (goal.deadline_mode === 'flexible_period')
    return FLEXIBLE_PERIODS.find((period) => period.id === goal.flexible_period)?.label ?? '';
  if (goal.deadline_mode === 'fixed_date' && goal.due_on)
    return `Pour le ${new Date(`${goal.due_on}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`;
  return 'Sans date limite';
}
