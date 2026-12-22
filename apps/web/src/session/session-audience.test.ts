import { describe, expect, it } from 'vitest';
import { audienceNote, requireSessionVisibility } from './session-audience';

describe('qui voit une séance', () => {
  it('refuse une réponse illisible au lieu d’annoncer « Privé »', () => {
    expect(() => requireSessionVisibility(null, 's')).toThrow();
    expect(() =>
      requireSessionVisibility({ session_id: 'x', level: null, usual: 'private' }, 's'),
    ).toThrow();
    expect(() =>
      requireSessionVisibility({ session_id: 's', level: 'public', usual: 'private' }, 's'),
    ).toThrow();
    expect(() => requireSessionVisibility({ session_id: 's', usual: 'private' }, 's')).toThrow();
  });

  it('garde le choix de la séance et le réglage habituel', () => {
    const row = { session_id: 's', level: 'friends', usual: 'private' };
    expect(requireSessionVisibility(row, 's')).toEqual(row);
  });

  it('dit ce que les amis voient dès que la séance est ouverte', () => {
    expect(audienceNote(null)).toBeNull();
    expect(audienceNote('private')).toContain('ne voient pas');
    expect(audienceNote('friends')).toContain('le sport, le jour');
  });
});
