import { FEEDBACK_APP_VERSION, type FeedbackStorageLike } from './feedback-types';

export const SURVEY_STORAGE_KEY = 'myrte.prototype.v2.survey';
export const SURVEY_FORM_NAME = 'myrte-prototype-avis';

export type TesterCircleId = 'famille' | 'collegues' | 'club_sport' | 'autre';
export type DeviceUsedId = 'smartphone' | 'desktop' | 'both';
export type SankeyReadabilityId = 'tres_clair' | 'moyen_aide' | 'trop_complexe';
export type DisclosureUsefulId = 'tres_utile' | 'utile_partiel' | 'pas_necessaire';
export type BetaInterestId = 'oui_volontiers' | 'peut_etre_selon_temps' | 'non_juste_maquette';
export type SurveyStepId = 'impressions' | 'clarity' | 'circle' | 'words' | 'profile';

export interface SurveyStepMeta {
  id: SurveyStepId;
  shortLabel: string;
  title: string;
  subtitle: string;
}

export const SURVEY_STEPS: readonly SurveyStepMeta[] = [
  {
    id: 'impressions',
    shortLabel: 'Ressenti',
    title: 'Première impression',
    subtitle: 'Deux notes rapides sur l’écran principal.',
  },
  {
    id: 'clarity',
    shortLabel: 'Lisibilité',
    title: 'Bilan & simplicité',
    subtitle: 'Ce qui vous aide à comprendre sans surcharge.',
  },
  {
    id: 'circle',
    shortLabel: 'Cercle',
    title: 'Motivation sans pression',
    subtitle: 'Sélectionnez tout ce qui vous parle dans Cercle.',
  },
  {
    id: 'words',
    shortLabel: 'En 2 mots',
    title: 'À garder ou alléger',
    subtitle: 'Facultatif — un mot suffit pour guider la suite.',
  },
  {
    id: 'profile',
    shortLabel: 'Suite',
    title: 'Dernière étape',
    subtitle: 'Votre intérêt pour la vraie version et votre lien.',
  },
];

export const CLARITY_SCORE_LABELS: readonly string[] = [
  'Confus',
  'Hésitant',
  'Correct',
  'Clair',
  'Évident',
];

export const PLAN_B_SCORE_LABELS: readonly string[] = [
  'Inutile',
  'Peu utile',
  'Utile',
  'Très utile',
  'Indispensable',
];

export interface SurveyDraft {
  testerName: string;
  testerCircle: TesterCircleId;
  deviceUsed: DeviceUsedId;
  clarityScore: number;
  planBScore: number;
  sankeyReadability: SankeyReadabilityId;
  disclosureUseful: DisclosureUsefulId;
  socialPreferences: string[];
  mustKeepP0: string;
  toSimplifyP1: string;
  betaInterest: BetaInterestId;
  freeComment: string;
}

export interface SubmittedSurveyRecord {
  id: string;
  createdAt: string;
  deliveryStatus: 'netlify' | 'local-file' | 'local-only';
  tester_name: string;
  tester_circle: string;
  device_used: string;
  clarity_score: string;
  plan_b_score: string;
  sankey_readability: string;
  disclosure_useful: string;
  social_preferences: string;
  must_keep_p0: string;
  to_simplify_p1: string;
  beta_interest: string;
  free_comment: string;
  app_version: string;
}

export const TESTER_CIRCLE_OPTIONS: readonly { id: TesterCircleId; label: string }[] = [
  { id: 'famille', label: 'Famille / Proches' },
  { id: 'collegues', label: 'Collègue / Conjoint' },
  { id: 'club_sport', label: 'Groupe sport / Course' },
  { id: 'autre', label: 'Autre / Connaissance' },
];

export const DEVICE_USED_OPTIONS: readonly { id: DeviceUsedId; label: string }[] = [
  { id: 'smartphone', label: 'Smartphone' },
  { id: 'desktop', label: 'Ordinateur (PC / Mac)' },
  { id: 'both', label: 'Les deux' },
];

export const SANKEY_READABILITY_OPTIONS: readonly { id: SankeyReadabilityId; label: string }[] = [
  { id: 'tres_clair', label: 'Très lisible en 5 secondes' },
  { id: 'moyen_aide', label: 'Compréhensible avec le texte explicatif' },
  { id: 'trop_complexe', label: 'Trop chargé ou difficile à lire' },
];

export const DISCLOSURE_USEFUL_OPTIONS: readonly { id: DisclosureUsefulId; label: string }[] = [
  { id: 'tres_utile', label: 'Oui, rassurant de pouvoir creuser sans encombrer l’écran' },
  { id: 'utile_partiel', label: 'Intéressant mais je préfère tout voir plus vite' },
  { id: 'pas_necessaire', label: 'Je n’en ai pas ressenti le besoin' },
];

export const SOCIAL_PREFERENCE_OPTIONS: readonly { id: string; label: string }[] = [
  { id: 'sos_coup_de_mou', label: 'Bouton SOS « Coup de mou »' },
  { id: 'cercle_proche', label: 'Fil bienveillant du Cercle proche' },
  { id: 'defis_persos', label: 'Défis personnels équilibrés (110 % / 115 %)' },
  { id: 'defi_cooperatif', label: 'Défi coopératif collectif (« Pierre à l’édifice »)' },
  { id: 'sorties_locales', label: 'Sorties locales ville + rayon sans GPS' },
  { id: 'bingo_collectif', label: 'Grille Bingo de la semaine' },
];

export const BETA_INTEREST_OPTIONS: readonly { id: BetaInterestId; label: string }[] = [
  { id: 'oui_volontiers', label: 'Oui, volontiers pour tester la vraie app (J0)' },
  { id: 'peut_etre_selon_temps', label: 'Peut-être selon mon emploi du temps' },
  { id: 'non_juste_maquette', label: 'Non, je donne juste mon avis sur la maquette' },
];

export function createEmptySurveyDraft(
  initialTesterName = '',
  defaultDevice: DeviceUsedId = 'smartphone',
): SurveyDraft {
  return {
    testerName: initialTesterName,
    testerCircle: 'famille',
    deviceUsed: defaultDevice,
    clarityScore: 4,
    planBScore: 4,
    sankeyReadability: 'tres_clair',
    disclosureUseful: 'tres_utile',
    socialPreferences: ['sos_coup_de_mou', 'defi_cooperatif'],
    mustKeepP0: '',
    toSimplifyP1: '',
    betaInterest: 'oui_volontiers',
    freeComment: '',
  };
}

function findLabel<T extends string>(
  options: readonly { id: T; label: string }[],
  id: T,
  fallback: string,
): string {
  return options.find((opt) => opt.id === id)?.label ?? fallback;
}

export function buildSurveyNetlifyFields(
  draft: SurveyDraft,
  appVersion: string = FEEDBACK_APP_VERSION,
): Record<string, string> {
  const clarity = Math.min(5, Math.max(1, Math.round(draft.clarityScore)));
  const planB = Math.min(5, Math.max(1, Math.round(draft.planBScore)));
  const socialLabels = draft.socialPreferences
    .map((id) => SOCIAL_PREFERENCE_OPTIONS.find((opt) => opt.id === id)?.label ?? id)
    .filter((label) => label.trim().length > 0);

  return {
    'bot-field': '',
    tester_name: draft.testerName.trim(),
    tester_circle: findLabel(TESTER_CIRCLE_OPTIONS, draft.testerCircle, 'Famille / Proches'),
    device_used: findLabel(DEVICE_USED_OPTIONS, draft.deviceUsed, 'Smartphone'),
    clarity_score: String(clarity),
    plan_b_score: String(planB),
    sankey_readability: findLabel(
      SANKEY_READABILITY_OPTIONS,
      draft.sankeyReadability,
      'Très lisible en 5 secondes',
    ),
    disclosure_useful: findLabel(
      DISCLOSURE_USEFUL_OPTIONS,
      draft.disclosureUseful,
      'Oui, rassurant de pouvoir creuser sans encombrer l’écran',
    ),
    social_preferences: socialLabels.length > 0 ? socialLabels.join(' ; ') : 'Aucune sélectionnée',
    must_keep_p0: draft.mustKeepP0.trim(),
    to_simplify_p1: draft.toSimplifyP1.trim(),
    beta_interest: findLabel(
      BETA_INTEREST_OPTIONS,
      draft.betaInterest,
      'Oui, volontiers pour tester la vraie app (J0)',
    ),
    free_comment: draft.freeComment.trim(),
    app_version: appVersion,
  };
}

export function encodeSurveyNetlifyBody(fields: Record<string, string>): string {
  const params = new URLSearchParams();
  params.set('form-name', SURVEY_FORM_NAME);
  for (const [key, value] of Object.entries(fields)) {
    params.set(key, value);
  }
  return params.toString();
}

function getDefaultStorage(override?: FeedbackStorageLike | null): FeedbackStorageLike | null {
  if (override !== undefined) return override;
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
    return globalThis.localStorage;
  }
  return null;
}

export function loadSurveyHistory(storage?: FeedbackStorageLike | null): SubmittedSurveyRecord[] {
  const store = getDefaultStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(SURVEY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SubmittedSurveyRecord =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as Partial<SubmittedSurveyRecord>).id === 'string' &&
        typeof (item as Partial<SubmittedSurveyRecord>).clarity_score === 'string',
    );
  } catch {
    return [];
  }
}

export function saveSurveyRecord(
  record: SubmittedSurveyRecord,
  storage?: FeedbackStorageLike | null,
): SubmittedSurveyRecord[] {
  const current = loadSurveyHistory(storage);
  const next = [record, ...current];
  const store = getDefaultStorage(storage);
  if (store) {
    try {
      store.setItem(SURVEY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in prototype preview
    }
  }
  return next;
}

export function exportSurveyHistoryJson(records: readonly SubmittedSurveyRecord[]): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      formName: SURVEY_FORM_NAME,
      appVersion: FEEDBACK_APP_VERSION,
      count: records.length,
      items: records,
    },
    null,
    2,
  );
}
