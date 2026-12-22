import { describe, expect, it } from 'vitest';
import { activeSentence, newsSentence } from './circle-sentences';

const person = (name: string, activity_label: string | null = null) => ({
  user_id: name,
  name,
  activity_label,
});

describe('home circle sentences', () => {
  it('names up to two close friends, then counts', () => {
    expect(activeSentence([])).toBeNull();
    expect(activeSentence([person('Prisca M.', 'Course')])).toBe(
      'Prisca M. a bougé aujourd’hui · Course',
    );
    expect(activeSentence([person('A'), person('B')])).toBe('A et B ont bougé aujourd’hui');
    expect(activeSentence([person('A'), person('B'), person('C')])).toBe(
      'A, B et 1 autre ont bougé aujourd’hui',
    );
  });

  it('keeps news on one line and says nothing without news', () => {
    expect(newsSentence({ requests: 0, new_comments: 0, new_reactions: 0 })).toBeNull();
    expect(newsSentence({ requests: 1, new_comments: 0, new_reactions: 2 })).toBe(
      '1 demande d’ami · 2 nouvelles réactions',
    );
  });
});
