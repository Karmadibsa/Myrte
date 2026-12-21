import { describe, expect, it } from 'vitest';
import { eventOf, feedbackOf, isDemoMessage, screenNameOf, type DemoMessage } from './demo-frame';
import { MISSIONS } from './flows/Missions';

const message = (name: string, args: Record<string, unknown> = {}): DemoMessage => ({
  source: 'myrte-demo',
  name,
  args,
});

describe('messages de l’application', () => {
  it('ne retient que ses propres messages', () => {
    expect(isDemoMessage(message('route', { path: '/accueil' }))).toBe(true);
    for (const other of [null, 'texte', { name: 'route' }, { source: 'autre', name: 'route' }])
      expect(isDemoMessage(other)).toBe(false);
  });

  it('valide chaque mission avec l’action correspondante', () => {
    const actions: Record<string, DemoMessage> = {
      account: message('complete_onboarding'),
      planb: message('activate_session_plan_b'),
      done: message('record_session_result_idempotent', {
        p_result_status: 'completed_as_planned',
      }),
      sos: message('create_support_request_idempotent'),
      sankey: message('sankey', { label: 'Plan B activé : 2' }),
      encourage: message('respond_support_request'),
      logout: message('auth.signIn'),
    };
    for (const mission of MISSIONS.filter(({ id }) => id !== 'feedback')) {
      const found = eventOf(actions[mission.id]!);
      expect(found && mission.done(found.event, found.detail), mission.id).toBe(true);
    }
  });

  it('ne confond pas une autre action avec une mission réussie', () => {
    const sankey = MISSIONS.find(({ id }) => id === 'sankey')!;
    const other = eventOf(message('sankey', { label: 'Adaptées : 2' }))!;
    expect(sankey.done(other.event, other.detail)).toBe(false);
    const cancelled = message('record_session_result_idempotent', { p_result_status: 'cancelled' });
    expect(eventOf(cancelled)?.event).toBe('session.cancelled');
    expect(eventOf(message('get_week_sessions'))).toBeNull();
  });

  it('relit le retour écrit dans le vrai formulaire', () => {
    const feedback = feedbackOf(
      message('submit_feedback_report', {
        p_kind: 'bug',
        p_route_path: '/seances/:id',
        p_category: 'Aujourd’hui et Plan B',
        p_severity: 'annoying',
        p_summary: 'Bouton — Il ne réagit pas — parfois',
        p_metadata: { title: 'Bouton', element_path: 'Fiche de séance → Enregistrer' },
      }),
    );
    expect(feedback).toMatchObject({
      kind: 'bug',
      title: 'Bouton',
      message: 'Il ne réagit pas — parfois',
      screen: 'Fiche de séance',
      element: 'Fiche de séance → Enregistrer',
    });
  });

  it('nomme les écrans en clair', () => {
    expect(screenNameOf('/seances/spontanee')).toBe('Activité spontanée');
    expect(screenNameOf('/seances/abc/modifier')).toBe('Fiche de séance');
    expect(screenNameOf('/bienvenue/etude')).toBe('Présentation de l’étude');
    expect(screenNameOf('/inconnu')).toBe('Application');
  });
});
