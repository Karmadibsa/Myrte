import { describe, expect, it } from 'vitest';
import { mayUseLocalQueueRead } from './queue-read';

describe('direct Dexie queue read privacy gate', () => {
  it('permits results only within the same active confidentiality epoch', () => {
    expect(mayUseLocalQueueRead(3, 3, true)).toBe(true);
    expect(mayUseLocalQueueRead(3, 4, true)).toBe(false);
    expect(mayUseLocalQueueRead(3, 3, false)).toBe(false);
    expect(mayUseLocalQueueRead(3, 4, false)).toBe(false);
  });
});
