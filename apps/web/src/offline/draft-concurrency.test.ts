import { describe, expect, it } from 'vitest';
import { isDraftOperationResultCurrent, mayReplaceDraft } from './draft-concurrency';

describe('local draft revision guard', () => {
  const owner = 'synthetic-account-one';
  const original = { userId: owner, revisionToken: 'first-random-revision' };

  it('creates a new record only when the expected revision is empty', () => {
    expect(mayReplaceDraft(undefined, owner, null)).toBe(true);
    expect(mayReplaceDraft(undefined, owner, 'a-revision')).toBe(false);
    expect(mayReplaceDraft(undefined, '', null)).toBe(false);
  });

  it('accepts only the exact token of the current local version', () => {
    expect(mayReplaceDraft(original, owner, original.revisionToken)).toBe(true);
    expect(mayReplaceDraft(original, owner, null)).toBe(false);
    expect(mayReplaceDraft(original, owner, 'outdated-revision')).toBe(false);
  });

  it('never allows a draft from another account to be overwritten or deleted', () => {
    expect(mayReplaceDraft(original, 'synthetic-account-two', original.revisionToken)).toBe(false);
    expect(mayReplaceDraft({ userId: 'synthetic-account-two' }, owner, null)).toBe(false);
  });

  it('supports historical drafts with no token only for their own account', () => {
    expect(mayReplaceDraft({ userId: owner }, owner, null)).toBe(true);
    expect(mayReplaceDraft({ userId: owner }, owner, 'newer-token')).toBe(false);
  });

  it('forces tab B to reload after tab A writes a revision', () => {
    const shared = { userId: owner, revisionToken: 'tab-a-committed-version' };
    const tabARevision = shared.revisionToken;
    const tabBOldRevision: string | null = null;
    expect(mayReplaceDraft(shared, owner, tabARevision)).toBe(true);
    expect(mayReplaceDraft(shared, owner, tabBOldRevision)).toBe(false);
    // A later delete from B must obey the same rule as a save.
    expect(mayReplaceDraft(shared, owner, tabBOldRevision)).toBe(false);
  });
});

describe('privacy epoch after an IndexedDB draft transaction', () => {
  it('keeps a committed result valid only while privacy remains available', () => {
    expect(isDraftOperationResultCurrent(8, 8, true)).toBe(true);
    expect(isDraftOperationResultCurrent(8, 9, true)).toBe(false);
    expect(isDraftOperationResultCurrent(8, 8, false)).toBe(false);
    expect(isDraftOperationResultCurrent(0, 1, false)).toBe(false);
  });
});
