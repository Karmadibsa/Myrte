import { describe, expect, it } from 'vitest';
import { getOfflineRecovery } from './recovery';

describe('offline recovery targets', () => {
  it('links a result conflict back to its session', () => {
    const recovery = getOfflineRecovery('record_session_result', {
      sessionId: '11111111-1111-4111-8111-111111111111',
      expectedUpdatedAt: '2026-10-07T08:00:00.000Z',
      clientRequestId: '22222222-2222-4222-8222-222222222222',
      resultStatus: 'completed_as_planned',
      secondaryReasonIds: [],
    });

    expect(recovery.href).toBe('/seances/11111111-1111-4111-8111-111111111111');
    expect(recovery.actionLabel).toBe('Rouvrir la séance');
  });

  it('falls back to history for an unreadable stale result payload', () => {
    expect(getOfflineRecovery('record_session_result', { stale: true }).href).toBe(
      '/suivi/historique',
    );
  });

  it('routes weekly review attention back to reviews', () => {
    const recovery = getOfflineRecovery('submit_weekly_review', {
      weekStart: '2026-10-05',
      helpedOrComplicatedText: '',
      wantsChange: 'no',
      expectedUpdatedAt: null,
      clientRequestId: '33333333-3333-4333-8333-333333333333',
    });

    expect(recovery.href).toBe('/suivi/bilans');
    expect(recovery.label).toContain('2026-10-05');
  });

  it('routes spontaneous-session attention back to the spontaneous entry', () => {
    const recovery = getOfflineRecovery('create_spontaneous_session', {
      activityTypeId: '11111111-1111-4111-8111-111111111111',
      actualStartedAt: '2026-10-07T12:00:00.000Z',
      clientRequestId: '22222222-2222-4222-8222-222222222222',
      feelingScore: 2,
    });

    expect(recovery.href).toBe('/seances/spontanee');
    expect(recovery.label).toBe('Activité spontanée');
  });

  it('routes planned-session attention back to the week', () => {
    expect(getOfflineRecovery('create_planned_session', {}).href).toBe('/semaine');
  });

  it('does not mislabel an unrecognized older queue kind as a planned session', () => {
    const route = getOfflineRecovery(
      'deprecated_unknown_kind' as Parameters<typeof getOfflineRecovery>[0],
      { privateFreeText: 'synthetic secret' },
    );
    expect(route.href).toBe('/parametres/donnees');
    expect(route.label).toBe('Saisie locale non reconnue');
    expect(JSON.stringify(route)).not.toContain('synthetic secret');
  });
});
