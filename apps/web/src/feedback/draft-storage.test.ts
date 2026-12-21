import { describe, expect, it, vi } from 'vitest';
import { clearFeedbackDraft, FEEDBACK_DRAFT_KEY, FEEDBACK_TITLE_KEY } from './draft-storage';

describe('clearFeedbackDraft', () => {
  it('removes both the text and the title', () => {
    const removeItem = vi.fn();
    clearFeedbackDraft({ removeItem });
    expect(removeItem.mock.calls.flat()).toEqual([FEEDBACK_DRAFT_KEY, FEEDBACK_TITLE_KEY]);
  });

  it('never blocks a sign-out when storage is unavailable', () => {
    const removeItem = vi.fn(() => {
      throw new Error('blocked');
    });
    expect(() => clearFeedbackDraft({ removeItem })).not.toThrow();
  });
});
