import { describe, expect, it } from 'vitest';
import { requestFriendshipInputSchema, sendEncouragementInputSchema } from './social';

describe('social inputs', () => {
  it('rejects fuzzy/free-text handles', () => {
    expect(requestFriendshipInputSchema.safeParse({ socialHandle: 'Jean Dupont' }).success).toBe(false);
  });

  it('only accepts predefined encouragement reactions', () => {
    expect(sendEncouragementInputSchema.safeParse({
      recipientUserId: '00000000-0000-4000-8000-000000000001',
      reactionKey: 'bravo',
    }).success).toBe(true);
    expect(sendEncouragementInputSchema.safeParse({
      recipientUserId: '00000000-0000-4000-8000-000000000001',
      reactionKey: 'message_libre',
    }).success).toBe(false);
  });
});
