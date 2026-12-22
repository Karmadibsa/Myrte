/** Étiquettes de séance par sport (CDC V2 §3). Clés recopiées dans la migration 0152, égalité testée. */
export const SESSION_LABELS = {
  running: [
    { key: 'easy', label: 'Endurance (EF)' },
    { key: 'intervals', label: 'Fractionné' },
    { key: 'long', label: 'Sortie longue' },
    { key: 'recovery', label: 'Souple, récup' },
    { key: 'social', label: 'Sortie sociale' },
  ],
  trail_running: [
    { key: 'easy', label: 'Endurance (EF)' },
    { key: 'hills', label: 'Côtes, D+' },
    { key: 'long', label: 'Sortie longue' },
    { key: 'run_hike', label: 'Rando-course' },
    { key: 'recovery', label: 'Souple' },
  ],
  cycling: [
    { key: 'flat', label: 'Endurance, plat' },
    { key: 'climb', label: 'Bosses, grimpe' },
    { key: 'long', label: 'Sortie longue' },
    { key: 'recovery', label: 'Souple, récup' },
    { key: 'home_trainer', label: 'Home-trainer' },
  ],
  swimming: [
    { key: 'endurance', label: 'Endurance' },
    { key: 'intervals', label: 'Fractionné' },
    { key: 'technique', label: 'Technique, éducatifs' },
    { key: 'recovery', label: 'Détente, récup' },
  ],
  walking_hiking: [
    { key: 'active_walk', label: 'Marche active' },
    { key: 'hike', label: 'Randonnée' },
    { key: 'stroll', label: 'Balade, récup' },
  ],
  strength: [
    { key: 'full_body', label: 'Full body' },
    { key: 'upper_body', label: 'Haut du corps' },
    { key: 'lower_body', label: 'Bas du corps' },
    { key: 'core', label: 'Gainage' },
    { key: 'bodyweight', label: 'Poids du corps' },
    { key: 'mobility', label: 'Mobilité' },
  ],
  other: [
    { key: 'cardio', label: 'Cardio' },
    { key: 'technique', label: 'Technique' },
    { key: 'match', label: 'Match, collectif' },
    { key: 'mobility', label: 'Mobilité, détente' },
  ],
} as const;

export type LabelGroup = keyof typeof SESSION_LABELS;

const isLabelGroup = (value: string | null | undefined): value is LabelGroup =>
  typeof value === 'string' && Object.hasOwn(SESSION_LABELS, value);

/** Un sport sans liste à lui, ou créé par la personne, reçoit celle de « Autre ». */
export const labelGroupOf = (activityKey: string | null | undefined): LabelGroup =>
  isLabelGroup(activityKey) ? activityKey : 'other';

export const labelsOf = (group: LabelGroup): ReadonlyArray<{ key: string; label: string }> =>
  SESSION_LABELS[group];

/** Sports où le dénivelé se demande ; le D− seulement en trail. */
export const elevationFieldsOf = (group: LabelGroup): { gain: boolean; loss: boolean } => ({
  gain: group === 'trail_running' || group === 'cycling' || group === 'walking_hiking',
  loss: group === 'trail_running',
});
