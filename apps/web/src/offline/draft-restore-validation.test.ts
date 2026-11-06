import { describe, expect, it } from 'vitest';
import { inspectLocalDraft } from './draft-restore-validation';

type Draft = { clientRequestId: string; potentiallySent?: boolean };
const parser = (value: unknown): Draft | null =>
  value &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  typeof (value as Draft).clientRequestId === 'string'
    ? (value as Draft)
    : null;

describe('owned offline draft interpretation', () => {
  it('distinguishes truly absent rows from corrupted, present user data', () => {
    expect(inspectLocalDraft(null, 'planned_session', parser)).toEqual({ status: 'absent' });
    expect(inspectLocalDraft(undefined, 'planned_session', parser)).toEqual({ status: 'absent' });
    expect(
      inspectLocalDraft({ kind: 'planned_session', payload: null }, 'planned_session', parser),
    ).toEqual({ status: 'unreadable' });
    expect(
      inspectLocalDraft({ kind: 'planned_session', payload: {} }, 'planned_session', parser),
    ).toEqual({ status: 'unreadable' });
  });

  it('keeps a potentially-dispatched original ID when fully readable', () => {
    const draft = { clientRequestId: 'original-request-id', potentiallySent: true };
    expect(
      inspectLocalDraft(
        { kind: 'spontaneous_session', payload: draft },
        'spontaneous_session',
        parser,
      ),
    ).toEqual({ status: 'restored', draft });
  });

  it('refuses unexpected stored kinds and cross-route identities', () => {
    const draft = { clientRequestId: 'request-id' };
    expect(
      inspectLocalDraft({ kind: 'session_edit', payload: draft }, 'session_result', parser),
    ).toEqual({ status: 'unreadable' });
    expect(
      inspectLocalDraft(
        { kind: 'session_result', payload: draft },
        'session_result',
        parser,
        (d) => d.clientRequestId === 'different-id',
      ),
    ).toEqual({ status: 'unreadable' });
  });

  it('quarantines parsing errors without promoting an existing row to absent', () => {
    expect(
      inspectLocalDraft({ kind: 'weekly_review', payload: { raw: 1 } }, 'weekly_review', () => {
        throw new Error('decode-failed');
      }),
    ).toEqual({ status: 'unreadable' });
  });
});
