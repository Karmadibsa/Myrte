import { describe, expect, it } from 'vitest';
import { OFFLINE_EXPIRY_WARNING_MS, summarizeLocalQueueRisk } from './queue-risk';

const fixedNow = new Date('2026-10-15T10:00:00Z');
const at = (offsetMs: number) => new Date(fixedNow.getTime() + offsetMs).toISOString();

describe('offline data-loss warning summary', () => {
  it('warns when a pending item expires in less than 24 hours', () => {
    const result = summarizeLocalQueueRisk(
      [
        { status: 'pending', expiresAt: at(OFFLINE_EXPIRY_WARNING_MS - 1000) },
        { status: 'syncing', expiresAt: at(OFFLINE_EXPIRY_WARNING_MS + 1000) },
      ],
      fixedNow,
    );
    expect(result.unsyncedCount).toBe(2);
    expect(result.expiringSoonCount).toBe(1);
    expect(result.conflictCount).toBe(0);
    expect(result.earliestExpiry).toBe(at(OFFLINE_EXPIRY_WARNING_MS - 1000));
  });

  it('includes failed and conflicting operations rather than treating them as saved', () => {
    const result = summarizeLocalQueueRisk(
      [
        { status: 'failed', expiresAt: at(30_000) },
        { status: 'conflict', expiresAt: at(60_000) },
      ],
      fixedNow,
    );
    expect(result.unsyncedCount).toBe(2);
    expect(result.conflictCount).toBe(2);
    expect(result.expiringSoonCount).toBe(2);
  });

  it('avoids inventing expiry dates from malformed legacy entries', () => {
    expect(
      summarizeLocalQueueRisk([{ status: 'pending', expiresAt: 'invalid' }], fixedNow),
    ).toEqual({ unsyncedCount: 1, conflictCount: 0, expiringSoonCount: 0, earliestExpiry: null });
  });

  it('returns no private text, identifiers, or timestamps for an empty queue', () => {
    expect(summarizeLocalQueueRisk([], fixedNow)).toEqual({
      unsyncedCount: 0,
      conflictCount: 0,
      expiringSoonCount: 0,
      earliestExpiry: null,
    });
  });
});
