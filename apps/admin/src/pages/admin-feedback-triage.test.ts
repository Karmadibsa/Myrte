import { describe, expect, it } from 'vitest';
import { requireAdminFeedbackReports, summarizeFeedbackReports } from './admin-feedback-triage';

describe('admin feedback triage helpers', () => {
  it('filters out malformed records and normalizes valid feedback rows', () => {
    const parsed = requireAdminFeedbackReports([
      {
        id: 'rep-1',
        kind: 'bug',
        route_path: '/accueil',
        category: 'Plan B',
        severity: 'blocking',
        summary: 'Plan B non enregistré',
        status: 'new',
        created_at: '2026-12-17T07:00:00Z',
      },
      {
        id: 'rep-bad',
        kind: 'unknown',
        route_path: '/accueil',
        category: 'Autre',
        severity: 'minor',
        summary: 'Ignoré',
        status: 'new',
        created_at: '2026-12-17T07:01:00Z',
      },
      null,
    ]);

    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.id).toBe('rep-1');
    expect(requireAdminFeedbackReports('not-an-array')).toEqual([]);
  });

  it('computes open, bug, idea, and total counts accurately', () => {
    const summary = summarizeFeedbackReports([
      {
        id: '1',
        kind: 'bug',
        route_path: '/accueil',
        category: 'Plan B',
        severity: 'annoying',
        summary: 'Bouton petit',
        status: 'new',
        created_at: '2026-12-17T07:00:00Z',
      },
      {
        id: '2',
        kind: 'idea',
        route_path: '/suivi/tendances',
        category: 'Sankey',
        severity: 'suggestion',
        summary: 'Afficher les pourcentages',
        status: 'triaged',
        created_at: '2026-12-17T07:05:00Z',
      },
      {
        id: '3',
        kind: 'bug',
        route_path: '/cercle',
        category: 'Cercle',
        severity: 'minor',
        summary: 'Faute de frappe',
        status: 'resolved',
        created_at: '2026-12-17T07:10:00Z',
      },
    ]);

    expect(summary).toEqual({
      total: 3,
      open: 2,
      bugs: 2,
      ideas: 1,
    });
  });
});
