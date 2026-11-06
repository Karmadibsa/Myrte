import { describe, expect, it } from 'vitest';
import type { LocalDraft, OfflineMutation } from '../offline/drafts';
import { buildLocalPersonalExport } from './local';

const owner = 'user-one';
const peer = 'user-two';
const time = '2026-10-15T13:00:00.000Z';

const drafts: LocalDraft[] = [
  {
    id: 'onboarding:user-one',
    userId: owner,
    kind: 'onboarding',
    updatedAt: time,
    payload: { whyText: 'Privé à moi' },
  },
  {
    id: 'onboarding:user-two',
    userId: peer,
    kind: 'onboarding',
    updatedAt: time,
    payload: { whyText: 'SECRET-AUTRE-COMPTE' },
  },
  {
    id: 'activity-catalog:user-one',
    userId: owner,
    kind: 'activity_catalog',
    updatedAt: time,
    payload: [{ id: '11111111-1111-4111-8111-111111111111', label: 'SECRET-CACHE-CONTENT' }],
  },
];

const mutations: OfflineMutation[] = [
  {
    id: 'create_planned_session:fake-own',
    userId: owner,
    kind: 'create_planned_session',
    payload: { intentionNote: 'Activité personnelle' },
    status: 'failed',
    claimToken: 'SECRET-CLAIM-TOKEN',
    lastError: 'SQL failed at https://example.test?token=SECRET-SERVER-TOKEN',
    attemptCount: 2,
    createdAt: time,
    updatedAt: time,
    expiresAt: time,
  },
  {
    id: 'create_planned_session:fake-peer',
    userId: peer,
    kind: 'create_planned_session',
    payload: { intentionNote: 'SECRET-AUTRE-COMPTE' },
    status: 'pending',
    lastError: 'network_error',
    attemptCount: 0,
    createdAt: time,
    updatedAt: time,
    expiresAt: time,
  },
];

describe('local personal data export', () => {
  it('contains only the active user’s drafts and queued operations', () => {
    const exported = buildLocalPersonalExport(drafts, mutations, owner, time);
    expect(exported.export_version).toBe('myrte-local-data-v1');
    expect(exported.server_sync).toBe('not_confirmed');
    expect(exported.drafts).toHaveLength(1);
    expect(exported.queued_mutations).toHaveLength(1);
    expect(exported.drafts[0]?.payload).toEqual({ whyText: 'Privé à moi' });
    expect(exported.queued_mutations[0]?.payload).toEqual({
      intentionNote: 'Activité personnelle',
    });
  });

  it('omits other users, database identifiers, claim tokens and raw server errors', () => {
    const json = JSON.stringify(buildLocalPersonalExport(drafts, mutations, owner, time));
    for (const secret of [
      'SECRET-AUTRE-COMPTE',
      'SECRET-CLAIM-TOKEN',
      'SECRET-SERVER-TOKEN',
      'SECRET-CACHE-CONTENT',
      'user-two',
    ]) {
      expect(json).not.toContain(secret);
    }
    expect(json).not.toContain('https://example.test');
    expect(json).not.toContain('lastError');
    expect(json).not.toContain('claimToken');
    expect(json).toContain('offline_mutation_replay_failed');
  });

  it('exports a valid empty snapshot without claiming it was saved on the server', () => {
    const exported = buildLocalPersonalExport(drafts, mutations, 'other-user', time);
    expect(exported.drafts).toEqual([]);
    expect(exported.queued_mutations).toEqual([]);
    expect(exported.server_sync).toBe('not_confirmed');
  });
});
