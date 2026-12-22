import { describe, expect, it } from 'vitest';
import {
  composeFeedbackSummary,
  detectFeedbackPiiWarnings,
  guessFeedbackCategory,
  sanitizeRoutePath,
  validateFeedbackDraft,
} from './web-feedback';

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

describe('sanitizeRoutePath et guessFeedbackCategory', () => {
  it('retire les identifiants et la requête', () => {
    expect(sanitizeRoutePath('/seances/6f1c2a9e-1111-4222-8333-444455556666?x=1#a')).toBe(
      '/seances/:id',
    );
    expect(sanitizeRoutePath('/suivi')).toBe('/suivi');
  });
  it('devine la zone depuis l’écran', () => {
    expect(guessFeedbackCategory('/suivi/historique')).toBe('Bilan et suivi des activités');
    expect(guessFeedbackCategory('/accueil')).toBe('Aujourd’hui et Plan B');
    expect(guessFeedbackCategory('/aide')).toBe('Autre');
  });
});

describe('composeFeedbackSummary', () => {
  it('ajoute « Comment reproduire » seulement quand c’est rempli', () => {
    expect(composeFeedbackSummary(' Bouton ', ' Il ne répond pas. ', '  ')).toBe(
      'Bouton — Il ne répond pas.',
    );
    expect(composeFeedbackSummary('Bouton', 'Il ne répond pas.', 'Ouvrir la semaine')).toBe(
      'Bouton — Il ne répond pas.\nComment reproduire : Ouvrir la semaine',
    );
  });
});
