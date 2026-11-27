import { describe, expect, it } from 'vitest';
import {
  FEEDBACK_APP_VERSION,
  FEEDBACK_STORAGE_KEY,
  TESTER_NAME_STORAGE_KEY,
  anonymizeFeedbackText,
  buildNetlifyPayloadFields,
  clearFeedbackHistory,
  createEmptyDraft,
  encodeNetlifyFormBody,
  exportFeedbackHistoryJson,
  extractSafeTargetFromElement,
  formatClickPoint,
  formatTargetRect,
  loadFeedbackHistory,
  loadTesterName,
  saveFeedbackRecord,
  saveTesterName,
  type FeedbackStorageLike,
  type QueryableElement,
  type SubmittedFeedbackRecord,
} from './feedback-types';

interface MockDomNode extends QueryableElement {
  attrs: Record<string, string>;
  parent?: MockDomNode;
  innerText?: string;
  value?: string;
}

function makeNode(
  attrs: Record<string, string>,
  parent?: MockDomNode,
  extra?: { innerText?: string; value?: string },
): MockDomNode {
  const node: MockDomNode = {
    attrs,
    ...(parent ? { parent } : {}),
    ...(extra?.innerText ? { innerText: extra.innerText } : {}),
    ...(extra?.value ? { value: extra.value } : {}),
    getAttribute(name: string): string | null {
      return node.attrs[name] ?? null;
    },
    closest(selector: string): QueryableElement | null {
      let cur: MockDomNode | undefined = node;
      while (cur) {
        if (
          selector === '[data-myrte-feedback-ui="true"]' &&
          cur.attrs['data-myrte-feedback-ui'] === 'true'
        ) {
          return cur;
        }
        if (selector === '[data-myrte-label]' && 'data-myrte-label' in cur.attrs) {
          return cur;
        }
        if (selector === '[data-myrte-screen]' && 'data-myrte-screen' in cur.attrs) {
          return cur;
        }
        cur = cur.parent;
      }
      return null;
    },
  };
  return node;
}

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
  it('captures only static data-myrte-* attributes and never reads personal innerText/value', () => {
    const screenEl = makeNode({ 'data-myrte-screen': "Onglet 1 : Aujourd'hui" });
    const buttonEl = makeNode(
      {
        'data-myrte-type': 'button',
        'data-myrte-label': 'Activer mon plan de secours',
      },
      screenEl,
      { innerText: 'Prisca 84.5 kg secret', value: 'momper.axel.99@gmail.com' },
    );
    const spanChild = makeNode({}, buttonEl, { innerText: 'texte sensible enfant' });

    const extracted = extractSafeTargetFromElement(spanChild, 'Écran par défaut');
    expect(extracted).toEqual({
      screen: "Onglet 1 : Aujourd'hui",
      type: 'button',
      label: 'Activer mon plan de secours',
      breadcrumb: "Onglet 1 : Aujourd'hui → Bouton « Activer mon plan de secours »",
    });
    expect(JSON.stringify(extracted)).not.toContain('84.5');
    expect(JSON.stringify(extracted)).not.toContain('gmail.com');
  });

  it('ignores elements belonging to the feedback UI overlay itself', () => {
    const overlay = makeNode({ 'data-myrte-feedback-ui': 'true' });
    const cancelBtn = makeNode({ 'data-myrte-label': 'Annuler' }, overlay);

    expect(extractSafeTargetFromElement(cancelBtn, 'Site Vitrine')).toBeNull();
  });

  it('encodes all 14 Netlify Forms fields cleanly with form-name=myrte-feedback', () => {
    const draft = {
      ...createEmptyDraft('bug', 'Prisca'),
      title: 'Le bouton ne décale pas au mardi',
      description: 'Sur mobile, rien ne se passe au clic.',
      details: 'Ouvrir Onglet 1 puis cliquer Plan de secours',
      severity: 'blocking' as const,
    };
    const fields = buildNetlifyPayloadFields(
      draft,
      {
        screen: "Onglet 1 : Aujourd'hui",
        type: 'button',
        label: 'Activer mon plan de secours',
        breadcrumb: "Onglet 1 : Aujourd'hui → Bouton « Activer mon plan de secours »",
      },
      {
        fallbackScreen: 'Application',
        viewportMode: 'mobile',
        theme: 'dark',
        persona: 'prisca',
        appVersion: FEEDBACK_APP_VERSION,
      },
    );

    const encoded = encodeNetlifyFormBody(fields);
    const decoded = new URLSearchParams(encoded);
    expect(decoded.get('form-name')).toBe('myrte-feedback');
    expect(decoded.get('bot-field')).toBe('');
    expect(decoded.get('feedback_type')).toBe('bug');
    expect(decoded.get('severity')).toBe('Bloquant');
    expect(decoded.get('tester_name')).toBe('Prisca');
    expect(decoded.get('target_screen')).toBe("Onglet 1 : Aujourd'hui");
    expect(decoded.get('target_type')).toBe('button');
    expect(decoded.get('target_label')).toBe('Activer mon plan de secours');
    expect(decoded.get('viewport_mode')).toBe('Mobile 390x844');
    expect(decoded.get('theme')).toBe('dark');
    expect(decoded.get('persona')).toBe('prisca');
    expect(decoded.get('app_version')).toBe(FEEDBACK_APP_VERSION);
  });

  it('saves, loads safely on corrupt JSON, exports JSON, and clears feedback history', () => {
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
      app_version: FEEDBACK_APP_VERSION,
    };

    const updated = saveFeedbackRecord(sample, store);
    expect(updated).toHaveLength(1);
    expect(loadFeedbackHistory(store)).toEqual([sample]);

    const json = JSON.parse(exportFeedbackHistoryJson(updated)) as {
      count: number;
      items: unknown[];
    };
    expect(json.count).toBe(1);
    expect(json.items).toHaveLength(1);

    clearFeedbackHistory(store);
    expect(loadFeedbackHistory(store)).toEqual([]);
  });

  it('persists and clears optional tester name in localStorage safely', () => {
    const store = createMemoryStorage();
    expect(loadTesterName(store)).toBe('');

    saveTesterName('  Stéphane  ', store);
    expect(store.getItem(TESTER_NAME_STORAGE_KEY)).toBe('Stéphane');
    expect(loadTesterName(store)).toBe('Stéphane');

    saveTesterName('   ', store);
    expect(loadTesterName(store)).toBe('');
  });

  it('formats element geometry, populates contextual payload fields, and degrades cleanly on storage quota errors', () => {
    const rectStr = formatTargetRect({
      x: 412,
      y: 520,
      width: 184,
      height: 44,
      viewportWidth: 1440,
      viewportHeight: 900,
    });
    expect(rectStr).toBe('184×44 px (x:412, y:520 / 1440×900)');

    const pointStr = formatClickPoint({
      x: 485,
      y: 540,
      relXPercent: 40,
      relYPercent: 45,
    });
    expect(pointStr).toBe('x:485, y:540 (40%, 45%)');

    const draft = { ...createEmptyDraft('idea', 'Axel'), description: 'Raccourci utile' };
    const fields = buildNetlifyPayloadFields(
      draft,
      {
        screen: "Onglet 1 : Aujourd'hui",
        type: 'button',
        label: 'Ajuster',
        containerLabel: "Aujourd'hui : Séance prioritaire",
        selectorHint: 'article.proto-hero-session > button.myrte-btn',
        rect: {
          x: 412,
          y: 520,
          width: 184,
          height: 44,
          viewportWidth: 1440,
          viewportHeight: 900,
        },
        clickPoint: { x: 485, y: 540, relXPercent: 40, relYPercent: 45 },
        breadcrumb:
          "Onglet 1 : Aujourd'hui → Aujourd'hui : Séance prioritaire → Bouton « Ajuster »",
      },
      {
        fallbackScreen: 'Application',
        viewportMode: 'desktop',
        theme: 'light',
        persona: 'axel',
        appVersion: FEEDBACK_APP_VERSION,
      },
      { screenshotIncluded: true },
    );

    expect(fields.target_selector).toBe('article.proto-hero-session > button.myrte-btn');
    expect(fields.target_rect).toBe('184×44 px (x:412, y:520 / 1440×900)');
    expect(fields.click_point).toBe('x:485, y:540 (40%, 45%)');
    expect(fields.screenshot_included).toBe('Oui');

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
        app_version: FEEDBACK_APP_VERSION,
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
