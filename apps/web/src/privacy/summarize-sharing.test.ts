import { describe, expect, it } from 'vitest';
import { summarizeSharing, type SharingPreset } from './sharing-preset';

const labels = [
  { key: 'completed_activity', label: 'Activité réalisée' },
  { key: 'feeling', label: 'Ressenti' },
] as const;

describe('summarizeSharing', () => {
  it('liste ce qui est partagé, les amis proches héritant des amis', () => {
    const rows: SharingPreset[] = [
      { audience: 'friend', permission_key: 'completed_activity', allowed: true },
      { audience: 'close_friend', permission_key: 'feeling', allowed: true },
    ];
    expect(summarizeSharing(rows, labels)).toEqual({
      friend: 'activité réalisée',
      closeFriend: 'activité réalisée, ressenti',
    });
  });
  it('dit « rien » quand rien n’est partagé', () => {
    expect(summarizeSharing([], labels).friend).toBe('rien pour le moment');
  });
});
