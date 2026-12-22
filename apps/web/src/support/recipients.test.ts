import { describe, expect, it } from 'vitest';
import { listNames, requireSupportRecipients } from './recipients';

const row = (over: Record<string, unknown>) => ({
  other_user_id: 'u1',
  display_name: 'Prisca',
  relationship_status: 'accepted',
  can_request_support: true,
  ...over,
});

describe('requireSupportRecipients', () => {
  it('ne garde que les relations acceptées qui autorisent la demande', () => {
    expect(
      requireSupportRecipients([
        row({}),
        row({ other_user_id: 'u2', can_request_support: false }),
        row({ other_user_id: 'u3', relationship_status: 'pending' }),
      ]),
    ).toEqual([{ id: 'u1', name: 'Prisca' }]);
  });

  it('refuse une réponse illisible au lieu d’annoncer « personne »', () => {
    expect(() => requireSupportRecipients(null)).toThrow();
    expect(() => requireSupportRecipients([row({ display_name: undefined })])).toThrow();
  });
});

it('écrit une liste de prénoms en français', () => {
  expect(listNames(['Prisca', 'Marie', 'William'])).toBe('Prisca, Marie et William');
});
