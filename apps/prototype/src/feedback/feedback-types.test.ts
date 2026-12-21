import { describe, expect, it } from 'vitest';
import {
  FEEDBACK_STORAGE_KEY,
  anonymizeFeedbackText,
  encodeNetlifyFormBody,
  loadFeedbackHistory,
  saveFeedbackRecord,
  type FeedbackStorageLike,
  type SubmittedFeedbackRecord,
} from './feedback-types';

function createMemoryStorage(): FeedbackStorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe('feedback-types', () => {
  it('names the Netlify form and keeps every field', () => {
    const body = new URLSearchParams(
      encodeNetlifyFormBody({ feedback_type: 'bug', title: 'Rien ne se passe & bloque' }),
    );
    expect(body.get('form-name')).toBe('myrte-feedback');
    expect(body.get('feedback_type')).toBe('bug');
    expect(body.get('title')).toBe('Rien ne se passe & bloque');
  });

  it('saves feedback and loads safely on corrupt JSON', () => {
    const store = createMemoryStorage();
    store.setItem(FEEDBACK_STORAGE_KEY, '{corrupt');
    expect(loadFeedbackHistory(store)).toEqual([]);

    const sample: SubmittedFeedbackRecord = {
      id: 'fb-1',
      createdAt: '2026-11-23T18:00:00.000Z',
      deliveryStatus: 'local-only',
      feedback_type: 'idea',
      title: 'Ajouter un raccourci repos',
      description: 'Bouton plus visible le dimanche soir',
      details: 'Évite de chercher dans le menu',
      severity: 'Non applicable (Idée)',
      target_screen: 'Onglet 4 : Bilan',
      target_type: 'sankey-ribbon',
      target_label: 'Séances adaptées',
      target_breadcrumb: 'Onglet 4 : Bilan → Ruban Sankey « Séances adaptées »',
      viewport_mode: 'Desktop 1440x900',
      theme: 'light',
      persona: 'axel',
      app_version: 'maquette-test',
    };

    const updated = saveFeedbackRecord(sample, store);
    expect(updated).toHaveLength(1);
    expect(loadFeedbackHistory(store)).toEqual([sample]);
  });

  it('degrades cleanly on storage quota errors', () => {
    let storedRaw: string | null = null;
    const quotaStore: FeedbackStorageLike = {
      getItem: (key) => (key === FEEDBACK_STORAGE_KEY ? storedRaw : null),
      setItem: (key, value) => {
        if (key === FEEDBACK_STORAGE_KEY && value.includes('data:image/')) {
          throw new Error('QuotaExceededError');
        }
        storedRaw = value;
      },
    };

    const saved = saveFeedbackRecord(
      {
        id: 'fb-quota',
        createdAt: '2026-11-24T20:00:00.000Z',
        deliveryStatus: 'local-only',
        feedback_type: 'bug',
        title: 'Test quota',
        description: 'Vérifie repli capture sur quota',
        details: '',
        severity: 'Gênant',
        target_screen: "Onglet 1 : Aujourd'hui",
        target_type: 'button',
        target_label: 'Ajuster',
        target_breadcrumb: "Onglet 1 : Aujourd'hui → Bouton « Ajuster »",
        screenshot_included: true,
        screenshot_data_url: 'data:image/png;base64,AAAA',
        viewport_mode: 'Desktop 1440x900',
        theme: 'light',
        persona: 'axel',
        app_version: 'maquette-test',
      },
      quotaStore,
    );

    expect(saved).toHaveLength(1);
    expect(saved[0]?.screenshot_data_url).toBeUndefined();
    expect(loadFeedbackHistory(quotaStore)).toHaveLength(1);
  });

  it('anonymizes emails and long digit sequences without stripping regular UI durations', () => {
    const cleaned = anonymizeFeedbackText(
      'Écrire à axel.test@example.org ou 06 12 34 56 78 après 45 min en 2026.',
    );
    expect(cleaned).toContain('[adresse]');
    expect(cleaned).toContain('[nombre]');
    expect(cleaned).not.toContain('example.org');
    expect(cleaned).not.toContain('06 12 34 56 78');
    expect(cleaned).toContain('45 min');
    expect(cleaned).toContain('2026');
  });
});
