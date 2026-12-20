import { describe, expect, it } from 'vitest';
import { inspectLocalDraft } from '../offline/draft-restore-validation';
import {
  emptyOnboardingDraft,
  isOnboardingDraftVisible,
  onboardingDraftId,
  parseOnboardingSubmission,
  readOnboardingDraft,
} from './draft';

const chosen = {
  ...emptyOnboardingDraft,
  currentSituation: 'restarting' as const,
  realisticMin: '1',
  normalRhythm: '2',
};

describe('resumable onboarding draft', () => {
  it('uses a distinct, account-scoped key', () => {
    expect(onboardingDraftId('user-a')).toBe('onboarding:user-a');
    expect(onboardingDraftId('user-a')).not.toBe(onboardingDraftId('user-b'));
    expect(() => onboardingDraftId('')).toThrow();
  });

  it('accepts an unfinished form without treating it as submitted onboarding', () => {
    expect(readOnboardingDraft(emptyOnboardingDraft)).toEqual(emptyOnboardingDraft);
    expect(parseOnboardingSubmission(emptyOnboardingDraft, 'Europe/Paris').success).toBe(false);
  });

  it('rejects corrupted or incomplete stored payloads without rendering them', () => {
    for (const invalid of [
      null,
      {},
      { ...chosen, displayName: 32 },
      { ...chosen, whyText: 'a'.repeat(2001) },
      { ...chosen, activityTypeIds: ['not-a-uuid'] },
      { ...emptyOnboardingDraft, currentSituation: 'unknown' },
    ]) {
      expect(readOnboardingDraft(invalid)).toBeNull();
    }
  });

  it('allows a valid submission with optional goals and no selected activity', () => {
    const draft = {
      ...chosen,
      displayName: 'Test E2E',
      realisticMin: '0',
      normalRhythm: '2',
    };
    const result = parseOnboardingSubmission(draft, 'Europe/Paris');
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.displayName).toBe('Test E2E');
      expect(result.data.activityTypeIds).toEqual([]);
      expect(result.data.realisticMinSessionsPerWeek).toBe(0);
    }
  });

  it('refuses a reversed rhythm, invalid numeric input and invalid handle', () => {
    const draft = { ...chosen, displayName: 'Test' };
    expect(
      parseOnboardingSubmission({ ...draft, realisticMin: '3', normalRhythm: '2' }, 'Europe/Paris')
        .success,
    ).toBe(false);
    expect(
      parseOnboardingSubmission({ ...draft, realisticMin: '', normalRhythm: '2' }, 'Europe/Paris')
        .success,
    ).toBe(false);
    expect(
      parseOnboardingSubmission(
        { ...draft, realisticMin: '22', normalRhythm: '22' },
        'Europe/Paris',
      ).success,
    ).toBe(false);
    // Un ancien brouillon avec un identifiant invalide ne bloque plus l'inscription.
    expect(
      parseOnboardingSubmission({ ...draft, socialHandle: 'a&b' }, 'Europe/Paris').success,
    ).toBe(true);
  });

  it("ignores a legacy handle and preserves the user's texts when valid", () => {
    const draft = {
      ...chosen,
      displayName: ' Sam ',
      socialHandle: 'SAM_TEST',
      whyText: 'Je veux reprendre à mon rythme.',
      goalText: 'Faire des activités agréables.',
    };
    const result = parseOnboardingSubmission(draft, 'Europe/Paris');
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.socialHandle).toBeUndefined();
      expect(result.data.whyText).toBe(draft.whyText);
    }
  });
});

describe('first-use form account scoping', () => {
  it('never exposes another account form during an auth transition', () => {
    expect(isOnboardingDraftVisible('account-a', 'account-a', true)).toBe(true);
    expect(isOnboardingDraftVisible('account-a', 'account-b', true)).toBe(false);
    expect(isOnboardingDraftVisible('account-a', null, true)).toBe(false);
    expect(isOnboardingDraftVisible(null, 'account-a', true)).toBe(false);
    expect(isOnboardingDraftVisible('account-a', 'account-a', false)).toBe(false);
  });
});

describe('onboarding local recovery contract', () => {
  it('never promotes a damaged existing why/goal draft into a new writable form', () => {
    const damaged = {
      kind: 'onboarding',
      payload: { ...chosen, whyText: 77 },
    };
    expect(inspectLocalDraft(damaged, 'onboarding', readOnboardingDraft)).toEqual({
      status: 'unreadable',
    });
    expect(inspectLocalDraft(null, 'onboarding', readOnboardingDraft)).toEqual({
      status: 'absent',
    });
  });

  it('preserves real user text from the stored draft when schema-valid', () => {
    const original = {
      ...chosen,
      whyText: 'Je veux retrouver le plaisir de bouger.',
      goalText: 'Sans contrainte rigide.',
    };
    expect(
      inspectLocalDraft(
        { kind: 'onboarding', payload: original },
        'onboarding',
        readOnboardingDraft,
      ),
    ).toEqual({ status: 'restored', draft: original });
  });
});

describe('aucune valeur pré-remplie', () => {
  it('laisse le rythme à choisir, sans « 1 » ni « 2 » par défaut', () => {
    expect(emptyOnboardingDraft.realisticMin).toBe('');
    expect(emptyOnboardingDraft.normalRhythm).toBe('');
  });
});

describe('aucune situation présélectionnée', () => {
  it('démarre vide et refuse l’envoi sans choix', () => {
    expect(emptyOnboardingDraft.currentSituation).toBe('');
    expect(
      parseOnboardingSubmission({ ...emptyOnboardingDraft, displayName: 'Sam' }, 'Europe/Paris')
        .success,
    ).toBe(false);
  });
});
