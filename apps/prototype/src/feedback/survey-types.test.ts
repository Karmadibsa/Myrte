import { describe, expect, it } from 'vitest';
import { FEEDBACK_APP_VERSION, type FeedbackStorageLike } from './feedback-types';
import {
  CLARITY_SCORE_LABELS,
  PLAN_B_SCORE_LABELS,
  SURVEY_FORM_NAME,
  SURVEY_STEPS,
  SURVEY_STORAGE_KEY,
  buildSurveyNetlifyFields,
  createEmptySurveyDraft,
  encodeSurveyNetlifyBody,
  exportSurveyHistoryJson,
  loadSurveyHistory,
  saveSurveyRecord,
  type SubmittedSurveyRecord,
} from './survey-types';

function createMemoryStorage(): FeedbackStorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe('survey-types', () => {
  it('encodes all 14 Netlify Forms fields with form-name=myrte-prototype-avis', () => {
    const draft = {
      ...createEmptySurveyDraft('Prisca', 'smartphone'),
      testerCircle: 'famille' as const,
      clarityScore: 5,
      planBScore: 5,
      sankeyReadability: 'tres_clair' as const,
      disclosureUseful: 'tres_utile' as const,
      socialPreferences: ['sos_coup_de_mou', 'defi_cooperatif'],
      mustKeepP0: 'Le plan B en 1 clic et la vue aérée',
      toSimplifyP1: 'Moins de chiffres sur le tableau du Bilan',
      betaInterest: 'oui_volontiers' as const,
      freeComment: 'Super fluide sur téléphone',
    };

    const fields = buildSurveyNetlifyFields(draft, FEEDBACK_APP_VERSION);
    expect(Object.keys(fields)).toEqual([
      'bot-field',
      'tester_name',
      'tester_circle',
      'device_used',
      'clarity_score',
      'plan_b_score',
      'sankey_readability',
      'disclosure_useful',
      'social_preferences',
      'must_keep_p0',
      'to_simplify_p1',
      'beta_interest',
      'free_comment',
      'app_version',
    ]);

    const encoded = encodeSurveyNetlifyBody(fields);
    const decoded = new URLSearchParams(encoded);
    expect(decoded.get('form-name')).toBe(SURVEY_FORM_NAME);
    expect(decoded.get('tester_name')).toBe('Prisca');
    expect(decoded.get('tester_circle')).toBe('Famille / Proches');
    expect(decoded.get('device_used')).toBe('Smartphone');
    expect(decoded.get('clarity_score')).toBe('5');
    expect(decoded.get('plan_b_score')).toBe('5');
    expect(decoded.get('social_preferences')).toContain('SOS');
    expect(decoded.get('must_keep_p0')).toBe('Le plan B en 1 clic et la vue aérée');
    expect(decoded.get('beta_interest')).toContain('Oui');
    expect(decoded.get('app_version')).toBe(FEEDBACK_APP_VERSION);
  });

  it('handles corrupt storage safely, saves records, and exports JSON', () => {
    const store = createMemoryStorage();
    store.setItem(SURVEY_STORAGE_KEY, '{invalid');
    expect(loadSurveyHistory(store)).toEqual([]);

    const sample: SubmittedSurveyRecord = {
      id: 'srv-1',
      createdAt: '2026-11-23T19:00:00.000Z',
      deliveryStatus: 'local-only',
      tester_name: 'Stéphane',
      tester_circle: 'Collègue / Conjoint',
      device_used: 'Ordinateur (PC / Mac)',
      clarity_score: '4',
      plan_b_score: '5',
      sankey_readability: 'Très lisible en 5 secondes',
      disclosure_useful: 'Oui, rassurant de pouvoir creuser sans encombrer l’écran',
      social_preferences: 'Bouton SOS « Coup de mou »',
      must_keep_p0: 'Plan B',
      to_simplify_p1: 'Aucun point bloquant',
      beta_interest: 'Oui, volontiers pour tester la vraie app (J0)',
      free_comment: 'Très prometteur',
      app_version: FEEDBACK_APP_VERSION,
    };

    const saved = saveSurveyRecord(sample, store);
    expect(saved).toHaveLength(1);
    expect(loadSurveyHistory(store)).toHaveLength(1);

    const parsed = JSON.parse(exportSurveyHistoryJson(saved)) as {
      formName: string;
      count: number;
      items: SubmittedSurveyRecord[];
    };
    expect(parsed.formName).toBe(SURVEY_FORM_NAME);
    expect(parsed.count).toBe(1);
    expect(parsed.items[0]?.tester_name).toBe('Stéphane');
  });

  it('defines 5 ordered wizard steps and 5 rating anchor labels', () => {
    expect(SURVEY_STEPS).toHaveLength(5);
    expect(new Set(SURVEY_STEPS.map((s) => s.id)).size).toBe(5);
    expect(CLARITY_SCORE_LABELS).toHaveLength(5);
    expect(PLAN_B_SCORE_LABELS).toHaveLength(5);
    expect(CLARITY_SCORE_LABELS.every((label) => label.trim().length > 0)).toBe(true);
    expect(PLAN_B_SCORE_LABELS.every((label) => label.trim().length > 0)).toBe(true);
  });
});
