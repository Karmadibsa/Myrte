import { describe, expect, it } from 'vitest';
import {
  createSupportRequestInputSchema,
  requestFriendshipInputSchema,
  sendEncouragementInputSchema,
} from './social';

describe('social inputs', () => {
  it('rejects fuzzy/free-text handles', () => {
    expect(requestFriendshipInputSchema.safeParse({ socialHandle: 'Jean Dupont' }).success).toBe(
      false,
    );
  });

  it('requires idempotency keys for social actions', () => {
    expect(
      sendEncouragementInputSchema.safeParse({
        recipientUserId: '00000000-0000-4000-8000-000000000001',
        reactionKey: 'bravo',
      }).success,
    ).toBe(false);

    expect(
      createSupportRequestInputSchema.safeParse({
        recipientUserIds: ['00000000-0000-4000-8000-000000000001'],
      }).success,
    ).toBe(false);
  });

  it('only accepts predefined encouragement reactions', () => {
    expect(
      sendEncouragementInputSchema.safeParse({
        recipientUserId: '00000000-0000-4000-8000-000000000001',
        reactionKey: 'bravo',
        clientRequestId: '11111111-1111-4111-8111-111111111111',
      }).success,
    ).toBe(true);
    expect(
      sendEncouragementInputSchema.safeParse({
        recipientUserId: '00000000-0000-4000-8000-000000000001',
        reactionKey: 'message_libre',
        clientRequestId: '11111111-1111-4111-8111-111111111111',
      }).success,
    ).toBe(false);
  });
});
