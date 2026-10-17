import { describe, expect, it, vi } from 'vitest';
import { createRemotePurgeCoordinator } from './remote-purge-coordinator';

describe('coalescing cross-tab privacy purge announcements', () => {
  it('runs cleanup only once while two transport signals overlap', async () => {
    let finish!: () => void;
    const cleanup = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    const phases: string[] = [];
    const receive = createRemotePurgeCoordinator(cleanup, (phase) => phases.push(phase));

    expect(receive()).toBe(true);
    expect(receive()).toBe(false);
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(phases).toEqual(['start']);

    finish();
    await Promise.resolve();
    expect(phases).toEqual(['start', 'complete']);

    // A separate future sign-out is not permanently suppressed.
    expect(receive()).toBe(true);
    expect(cleanup).toHaveBeenCalledTimes(2);
    finish();
    await Promise.resolve();
    expect(phases).toEqual(['start', 'complete', 'start', 'complete']);
  });

  it('fails closed on async failure and permits a later attempt', async () => {
    let reject!: (error: unknown) => void;
    const cleanup = vi.fn(() => new Promise<void>((_, fail) => { reject = fail; }));
    const phases: string[] = [];
    const receive = createRemotePurgeCoordinator(cleanup, (phase) => phases.push(phase));

    expect(receive()).toBe(true);
    expect(receive()).toBe(false);
    reject(new Error('synthetic IndexedDB failure'));
    await Promise.resolve();
    expect(phases).toEqual(['start', 'failed']);
    expect(receive()).toBe(true);
    reject(new Error('synthetic IndexedDB failure'));
    await Promise.resolve();
    expect(cleanup).toHaveBeenCalledTimes(2);
  });

  it('handles a synchronous storage exception without throwing', () => {
    const phases: string[] = [];
    const receive = createRemotePurgeCoordinator(
      () => { throw new Error('synthetic storage failure'); },
      (phase) => phases.push(phase),
    );
    expect(receive()).toBe(true);
    expect(phases).toEqual(['start', 'failed']);
    expect(receive()).toBe(true);
  });

  it('deduplicates a reentrant notification before cleanup begins', async () => {
    let finish!: () => void;
    const cleanup = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    const phases: string[] = [];
    let receive!: () => boolean;
    receive = createRemotePurgeCoordinator(cleanup, (phase) => {
      phases.push(phase);
      if (phase === 'start') expect(receive()).toBe(false);
    });

    expect(receive()).toBe(true);
    expect(cleanup).toHaveBeenCalledTimes(1);
    finish();
    await Promise.resolve();
    expect(phases).toEqual(['start', 'complete']);
  });

  it('invalidates local privacy before starting asynchronous deletion', async () => {
    let release!: () => void;
    const phases: string[] = [];
    const cleanup = vi.fn(() => {
      expect(phases).toEqual(['start']);
      return new Promise<void>((resolve) => { release = resolve; });
    });
    const receive = createRemotePurgeCoordinator(cleanup, (phase) => phases.push(phase));

    expect(receive()).toBe(true);
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(phases).toEqual(['start']);
    release();
    await Promise.resolve();
    expect(phases).toEqual(['start', 'complete']);
  });
});
