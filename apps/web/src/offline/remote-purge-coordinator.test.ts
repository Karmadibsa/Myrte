import { describe, expect, it, vi } from 'vitest';
import { createRemotePurgeCoordinator } from './remote-purge-coordinator';
import { advanceRemotePrivacyPurge, canAccessLocalPrivacy } from './privacy-purge-state';

describe('coalescing cross-tab privacy purge announcements', () => {
  it('runs cleanup only once while two transport signals overlap', async () => {
    let finish!: () => void;
    const cleanup = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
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
    const cleanup = vi.fn(
      () =>
        new Promise<void>((_, fail) => {
          reject = fail;
        }),
    );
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
      () => {
        throw new Error('synthetic storage failure');
      },
      (phase) => phases.push(phase),
    );
    expect(receive()).toBe(true);
    expect(phases).toEqual(['start', 'failed']);
    expect(receive()).toBe(true);
  });

  it('deduplicates a reentrant notification before cleanup begins', async () => {
    let finish!: () => void;
    const cleanup = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const phases: string[] = [];
    const receive: () => boolean = createRemotePurgeCoordinator(cleanup, (phase) => {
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
      return new Promise<void>((resolve) => {
        release = resolve;
      });
    });
    const receive = createRemotePurgeCoordinator(cleanup, (phase) => phases.push(phase));

    expect(receive()).toBe(true);
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(phases).toEqual(['start']);
    release();
    await Promise.resolve();
    expect(phases).toEqual(['start', 'complete']);
  });

  it('keeps local storage locked after a failed purge even when a retry succeeds', async () => {
    let failFirst!: (reason: Error) => void;
    let finishRetry!: () => void;
    const cleanup = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>((_, reject) => {
            failFirst = reject;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            finishRetry = resolve;
          }),
      );
    let state = { pending: 0, failed: false };
    const receive = createRemotePurgeCoordinator(cleanup, (phase) => {
      state = advanceRemotePrivacyPurge(state, phase);
    });

    expect(receive()).toBe(true);
    expect(canAccessLocalPrivacy(state, false)).toBe(false);
    failFirst(new Error('synthetic deletion failure'));
    await Promise.resolve();
    expect(state).toEqual({ pending: 0, failed: true });
    expect(canAccessLocalPrivacy(state, false)).toBe(false);

    expect(receive()).toBe(true);
    expect(state.pending).toBe(1);
    finishRetry();
    await Promise.resolve();
    expect(state).toEqual({ pending: 0, failed: true });
    expect(canAccessLocalPrivacy(state, false)).toBe(false);
  });

  it('does not start a second purge while reporting completion', async () => {
    let finish!: () => void;
    const cleanup = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const phases: string[] = [];
    const receive: () => boolean = createRemotePurgeCoordinator(cleanup, (phase) => {
      phases.push(phase);
      if (phase === 'complete') expect(receive()).toBe(false);
    });

    expect(receive()).toBe(true);
    finish();
    await Promise.resolve();
    expect(phases).toEqual(['start', 'complete']);
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(receive()).toBe(true);
  });

  it('does not start a second purge while reporting a synchronous failure', () => {
    const phases: string[] = [];
    const cleanup = vi.fn((): Promise<void> => {
      throw new Error('synthetic storage failure');
    });
    const receive: () => boolean = createRemotePurgeCoordinator(cleanup, (phase) => {
      phases.push(phase);
      if (phase === 'failed') expect(receive()).toBe(false);
    });

    expect(receive()).toBe(true);
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(phases).toEqual(['start', 'failed']);
    expect(receive()).toBe(true);
  });

  it('fails closed when reporting asynchronous completion throws', async () => {
    let finish!: () => void;
    const cleanup = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const receive = createRemotePurgeCoordinator(cleanup, (phase) => {
      if (phase === 'complete') throw new Error('synthetic notification failure');
    });

    expect(receive()).toBe(true);
    finish();
    await Promise.resolve();
    expect(receive()).toBe(false);
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('fails closed when reporting an asynchronous failure throws', async () => {
    let reject!: (error: Error) => void;
    const cleanup = vi.fn(
      () =>
        new Promise<void>((_, fail) => {
          reject = fail;
        }),
    );
    const receive = createRemotePurgeCoordinator(cleanup, (phase) => {
      if (phase === 'failed') throw new Error('synthetic notification failure');
    });

    expect(receive()).toBe(true);
    reject(new Error('synthetic deletion failure'));
    await Promise.resolve();
    expect(receive()).toBe(false);
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('fails closed when reporting a synchronous failure throws', () => {
    const cleanup = vi.fn((): Promise<void> => {
      throw new Error('synthetic storage failure');
    });
    const receive = createRemotePurgeCoordinator(cleanup, (phase) => {
      if (phase === 'failed') throw new Error('synthetic notification failure');
    });

    expect(receive()).toBe(true);
    expect(receive()).toBe(false);
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('does not run cleanup if the initial privacy notification throws', () => {
    const cleanup = vi.fn(() => Promise.resolve());
    const receive = createRemotePurgeCoordinator(cleanup, (phase) => {
      if (phase === 'start') throw new Error('synthetic gate failure');
    });

    expect(receive()).toBe(true);
    expect(cleanup).not.toHaveBeenCalled();
    expect(receive()).toBe(false);
    expect(cleanup).not.toHaveBeenCalled();
  });
  it('latches shared privacy failure when the initial notification cannot be delivered', () => {
    const cleanup = vi.fn(() => Promise.resolve());
    let state = { pending: 0, failed: false };
    const receive = createRemotePurgeCoordinator(cleanup, (phase) => {
      if (phase === 'start') throw new Error('synthetic start notification failure');
      state = advanceRemotePrivacyPurge(state, phase);
    });

    expect(receive()).toBe(true);
    expect(cleanup).not.toHaveBeenCalled();
    expect(state).toEqual({ pending: 0, failed: true });
    expect(canAccessLocalPrivacy(state, false)).toBe(false);
    expect(receive()).toBe(false);
  });
});
