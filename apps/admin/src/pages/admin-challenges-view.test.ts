import { describe, expect, it } from 'vitest';
import { checkChallengeForm, gaugeWidth } from './admin-challenges-view';

const good = {
  title: ' Défi de janvier ',
  startsOn: '2027-01-04',
  endsOn: '2027-01-31',
  target: '120',
};

describe('community challenge form', () => {
  it('accepts a valid form and trims the title', () => {
    expect(checkChallengeForm(good)).toEqual({
      ok: true,
      value: {
        title: 'Défi de janvier',
        startsOn: '2027-01-04',
        endsOn: '2027-01-31',
        targetSessions: 120,
      },
    });
  });

  it('refuses what the database would refuse', () => {
    expect(checkChallengeForm({ ...good, title: 'Dé' }).ok).toBe(false);
    expect(checkChallengeForm({ ...good, endsOn: '2027-01-01' }).ok).toBe(false);
    expect(checkChallengeForm({ ...good, endsOn: '2027-06-01' }).ok).toBe(false);
    expect(checkChallengeForm({ ...good, target: '0' }).ok).toBe(false);
    expect(checkChallengeForm({ ...good, target: '12.5' }).ok).toBe(false);
    expect(checkChallengeForm({ ...good, startsOn: '' }).ok).toBe(false);
  });

  it('keeps the gauge inside its track', () => {
    expect(gaugeWidth(-3)).toBe(0);
    expect(gaugeWidth(64)).toBe(64);
    expect(gaugeWidth(110)).toBe(100);
  });
});
