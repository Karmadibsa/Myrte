import { describe, expect, it } from 'vitest';
import {
  FEEDBACK_APP_VERSION,
  detectSensitivePii,
  type FeedbackStorageLike,
} from '../feedback/feedback-types';
import {
  feedbackFromNetlifyCsv,
  feedbackToCsv,
  feedbackToMarkdown,
  mergeFeedback,
  mergeWaitlist,
  parseFeedbackJson,
  readWaitlistArchive,
  saveWaitlistEntry,
  waitlistFromNetlifyCsv,
  waitlistToCsv,
} from './research-inbox';
import { createSession } from './tracking';

function memoryStorage(): FeedbackStorageLike {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => {
      m.set(k, v);
    },
    removeItem: (k) => {
      m.delete(k);
    },
  };
}

describe('research-inbox', () => {
  it('enregistre, déduplique et fusionne la liste d’attente avec les consentements des missions', () => {
    const store = memoryStorage();
    saveWaitlistEntry('  Camille@Example.FR ', 'vitrine', store);
    saveWaitlistEntry('camille@example.fr', 'vitrine', store);
    expect(readWaitlistArchive(store)).toHaveLength(1);

    const sConsented = createSession({
      tester: {
        firstName: 'Alex',
        email: 'alex.beta@example.org',
        researchConsent: true,
        recontactConsent: true,
      },
      edition: 'public',
      device: { type: 'téléphone', width: 390, height: 844, standalone: false },
      now: Date.parse('2026-12-15T11:00:00Z'),
      id: 'T-1',
    });
    const sNoRecontact = createSession({
      tester: {
        firstName: 'Noa',
        email: 'noa.private@example.org',
        researchConsent: true,
        recontactConsent: false,
      },
      edition: 'public',
      device: { type: 'ordinateur', width: 1440, height: 900, standalone: false },
      now: Date.parse('2026-12-15T12:00:00Z'),
      id: 'T-2',
    });

    const merged = mergeWaitlist(readWaitlistArchive(store), [sConsented, sNoRecontact]);
    expect(merged.map((m) => m.email)).toContain('camille@example.fr');
    expect(merged.map((m) => m.email)).toContain('alex.beta@example.org');
    expect(merged.map((m) => m.email)).not.toContain('noa.private@example.org');

    const csv = waitlistToCsv(merged);
    expect(csv).toContain('camille@example.fr');
    expect(csv).toContain('alex.beta@example.org');
  });

  it('parse les exports CSV Netlify waitlist et feedback ainsi que le JSON', () => {
    const wlCsv =
      'email,consent,Created at\r\n"Sam@Test.Fr",oui,2026-12-15T09:00:00Z\r\n"refus@test.fr",non,2026-12-15T09:05:00Z\r\n';
    const wl = waitlistFromNetlifyCsv(wlCsv);
    expect(wl).toHaveLength(1);
    expect(wl[0]?.email).toBe('sam@test.fr');

    const fbCsv =
      'feedback_type,title,description,severity,tester_name,target_screen,target_type,target_label,viewport_mode,theme,persona,app_version,Created at\r\n' +
      'bug,"Bouton trop petit","Le bouton est petit sur mobile",Gênant,Léo,"Aujourd’hui",card,"Carte séance","Téléphone 390×844",dark,axel,maquette-v4.0,2026-12-15T10:00:00Z\r\n';
    const fb = feedbackFromNetlifyCsv(fbCsv);
    expect(fb).toHaveLength(1);
    expect(fb[0]).toMatchObject({
      feedback_type: 'bug',
      title: 'Bouton trop petit',
      severity: 'Gênant',
      tester_name: 'Léo',
      deliveryStatus: 'netlify',
    });

    const json = JSON.stringify({ items: fb, count: 1, appVersion: FEEDBACK_APP_VERSION });
    expect(parseFeedbackJson(json)).toHaveLength(1);

    const merged = mergeFeedback(
      [{ ...fb[0]!, deliveryStatus: 'local-only' }],
      [{ ...fb[0]!, deliveryStatus: 'netlify' }],
    );
    expect(merged).toHaveLength(1);
    expect(merged[0]?.deliveryStatus).toBe('netlify');

    expect(feedbackToCsv(merged)).toContain('Bouton trop petit');
    expect(feedbackToMarkdown(merged)).toContain('### [BUG] Bouton trop petit');
  });

  it('détecte les e-mails et numéros potentiels sans altérer le texte saisi', () => {
    expect(detectSensitivePii('Texte normal avec 45 min')).toEqual({
      hasEmail: false,
      hasPhone: false,
    });
    expect(detectSensitivePii('Contacte-moi sur test@domaine.fr')).toEqual({
      hasEmail: true,
      hasPhone: false,
    });
    expect(detectSensitivePii('Appelle le 06 12 34 56 78')).toEqual({
      hasEmail: false,
      hasPhone: true,
    });
  });
});
