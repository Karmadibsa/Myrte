import { describe, expect, it } from 'vitest';
import { detectFeedbackPiiWarnings, validateFeedbackDraft } from './web-feedback';

describe('web feedback helpers', () => {
  it('flags potential PII or tokens without rewriting text', () => {
    const warnings = detectFeedbackPiiWarnings(
      'Contactez-moi sur alice@example.com ou 06 12 34 56 78 avec access_token=secret',
    );
    expect(warnings).toHaveLength(3);
  });

  it('returns no warnings on clean product feedback', () => {
    expect(
      detectFeedbackPiiWarnings('Le bouton Plan B gagnerait à être un peu plus grand sur mobile.'),
    ).toEqual([]);
  });

  it('validates summary length and category presence', () => {
    expect(
      validateFeedbackDraft({
        kind: 'bug',
        routePath: '/accueil',
        category: '',
        severity: 'minor',
        summary: 'Bouton décalé',
      }),
    ).toMatch(/catégorie/i);

    expect(
      validateFeedbackDraft({
        kind: 'idea',
        routePath: '/accueil',
        category: 'Mobile / lisibilité',
        severity: 'suggestion',
        summary: 'ok',
      }),
    ).toMatch(/3 caractères/i);

    expect(
      validateFeedbackDraft({
        kind: 'idea',
        routePath: '/accueil',
        category: 'Mobile / lisibilité',
        severity: 'suggestion',
        summary: 'Ajouter un raccourci Plan B dès la page d’accueil.',
      }),
    ).toBeNull();
  });
});
