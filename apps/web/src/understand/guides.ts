/**
 * Fiches repères « Comprendre / Le saviez-vous ? » (CDC V2 §3 et §12.1, niveau 3).
 * Repères généraux, jamais un plan d'entraînement ni un avis médical.
 */
export type GuideId =
  | 'easy_run'
  | 'intervals'
  | 'long_run'
  | 'walking'
  | 'cycling'
  | 'swimming'
  | 'strength'
  | 'progressivity';

export type Guide = {
  id: GuideId;
  /** Nom court, pour la pastille. */
  chip: string;
  title: string;
  /** À quel(s) sport(s) la fiche s'adresse. */
  sport: string;
  goal: string;
  cue: string;
  why: string;
  tip: string;
};

export const GUIDES: Record<GuideId, Guide> = {
  easy_run: {
    id: 'easy_run',
    chip: 'Endurance douce',
    title: 'Endurance fondamentale (EF)',
    sport: 'Course à pied / Trail',
    goal: 'Courir assez doucement pour pouvoir recommencer bientôt.',
    cue: 'Vous pouvez dire une phrase entière sans reprendre votre souffle.',
    why: 'Une allure facile fatigue moins : elle laisse de la place aux autres séances de la semaine.',
    tip: 'Un soir de fatigue, 25 minutes très faciles peuvent remplacer une séance rapide.',
  },
  intervals: {
    id: 'intervals',
    chip: 'Fractionné',
    title: 'Fractionné',
    sport: 'Course à pied / Trail et vélo',
    goal: 'Alterner des efforts courts et soutenus avec de vraies récupérations.',
    cue: 'La dernière répétition ressemble à la première : même allure, même geste.',
    why: 'Travailler un peu plus vite, sur peu de temps, aide à se sentir à l’aise aux allures plus lentes.',
    tip: 'Gardez un ou deux jours faciles ensuite. Fatigue au réveil ? Une sortie douce fait l’affaire.',
  },
  long_run: {
    id: 'long_run',
    chip: 'Sortie longue',
    title: 'Sortie longue',
    sport: 'Course à pied / Trail',
    goal: 'S’habituer à durer, sans chercher la vitesse.',
    cue: 'Vous finissez en vous disant que vous auriez pu continuer un peu.',
    why: 'Le corps s’habitue peu à peu à un effort plus long, et vous testez votre rythme et votre ravitaillement.',
    tip: 'En trail, marcher dans les montées raides fait partie de la sortie. Météo mauvaise ? Raccourcissez la boucle.',
  },
  walking: {
    id: 'walking',
    chip: 'Marche',
    title: 'Marche active',
    sport: 'Marche / Randonnée',
    goal: 'Bouger d’un bon pas, sans se mettre dans le rouge.',
    cue: 'Le pas est vif, mais vous pouvez encore discuter.',
    why: 'La marche est une vraie séance : elle fait travailler le souffle avec moins de chocs que la course.',
    tip: 'C’est un bon Plan B : 20 à 30 minutes près de chez vous, à la place d’une séance trop ambitieuse.',
  },
  cycling: {
    id: 'cycling',
    chip: 'Vélo',
    title: 'Vélo en endurance',
    sport: 'Vélo',
    goal: 'Rouler longtemps à une intensité que vous tenez facilement.',
    cue: 'Les jambes tournent vite et sans forcer, plutôt que lentement sur un gros braquet.',
    why: 'Le vélo fait travailler l’endurance sans les chocs de la course à pied.',
    tip: 'Mauvais temps ? 25 minutes de vélo d’appartement suffisent pour garder le rythme.',
  },
  swimming: {
    id: 'swimming',
    chip: 'Natation',
    title: 'Natation en aisance',
    sport: 'Natation',
    goal: 'Nager régulièrement, en gardant une respiration calme.',
    cue: 'Vous repartez après une courte pause en bout de ligne, sans être à bout de souffle.',
    why: 'L’eau porte le corps : tout travaille, avec peu de chocs.',
    tip: 'Bassin bientôt fermé ? Une version de 20 minutes compte aussi.',
  },
  strength: {
    id: 'strength',
    chip: 'Renforcement',
    title: 'Renforcement musculaire',
    sport: 'Tous sports',
    goal: 'Renforcer les jambes, le dos et le ventre en peu de temps.',
    cue: 'Vous arrêtez la série quand le geste se dégrade, pas quand vous n’en pouvez plus.',
    why: 'Des muscles plus solides aident à mieux encaisser les autres sports et les gestes du quotidien.',
    tip: 'Deux ou trois exercices à la maison suffisent : pratique les soirs de pluie ou de retour tardif.',
  },
  progressivity: {
    id: 'progressivity',
    chip: 'Progressivité',
    title: 'Progressivité',
    sport: 'Tous sports',
    goal: 'Augmenter petit à petit, une seule chose à la fois : la durée, la fréquence ou l’intensité.',
    cue: 'La semaine suivante vous paraît encore faisable, même si elle est chargée.',
    why: 'Le corps a besoin de temps pour s’adapter. Une petite séance tenue aide plus qu’une grosse séance reportée.',
    tip: 'Une douleur inhabituelle ? Arrêtez-vous, et demandez l’avis d’un professionnel de santé si elle dure.',
  },
};

const BY_SPORT: readonly { match: RegExp; guides: readonly GuideId[] }[] = [
  {
    match: /\b(course|courir|running|trail|footing)\b/,
    guides: ['easy_run', 'intervals', 'long_run'],
  },
  { match: /\b(marche|randonnee|rando)\b/, guides: ['walking'] },
  { match: /\b(velo|vtt|cyclisme)\b/, guides: ['cycling', 'intervals'] },
  { match: /\b(natation|nage|piscine)\b/, guides: ['swimming'] },
];
const FOR_ALL: readonly GuideId[] = ['strength', 'progressivity'];

/** Les fiches utiles pour une activité, la plus proche en premier. Jamais vide. */
export function guidesFor(activityLabel: string | null | undefined): Guide[] {
  const label = (activityLabel ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const own = BY_SPORT.find(({ match }) => match.test(label))?.guides ?? [];
  const isStrength = /renfo|muscu|gainage/.test(label);
  const shared = own.length > 0 || isStrength ? FOR_ALL : [...FOR_ALL].reverse();
  return [...own, ...shared].map((id) => GUIDES[id]);
}
