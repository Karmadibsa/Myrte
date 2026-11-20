import { describe, expect, it, vi } from 'vitest';
import {
  announcePrivacyPurge,
  isRemotePrivacyPurgePulse,
  LOCAL_PRIVACY_PURGE_STORAGE_KEY,
} from './privacy-purge-signal';

const pulse = '55555555-5555-4555-8555-555555555555';

describe('cross-tab privacy purge signals', () => {
  it('notifies both transports even when the sender supports BroadcastChannel', () => {
    const channel = { postMessage: vi.fn() };
    const storage = { setItem: vi.fn() };
    const createPulse = vi.fn(() => pulse);

    expect(announcePrivacyPurge(channel, storage, createPulse)).toBe('both');
    expect(channel.postMessage).toHaveBeenCalledTimes(1);
    expect(channel.postMessage).toHaveBeenCalledWith('purge');
    expect(storage.setItem).toHaveBeenCalledTimes(1);
    expect(storage.setItem).toHaveBeenCalledWith(LOCAL_PRIVACY_PURGE_STORAGE_KEY, pulse);
    expect(createPulse).toHaveBeenCalledTimes(1);
  });

  it('keeps the channel if storage throws or is unavailable', () => {
    const channel = { postMessage: vi.fn() };
    const brokenStorage = {
      setItem: () => {
        throw new Error('blocked');
      },
    };

    expect(announcePrivacyPurge(channel, brokenStorage, () => pulse)).toBe('channel');
    expect(announcePrivacyPurge(channel, null, () => pulse)).toBe('channel');
    expect(channel.postMessage).toHaveBeenCalledTimes(2);
  });

  it('uses storage if BroadcastChannel is absent or throws', () => {
    const storage = { setItem: vi.fn() };
    expect(announcePrivacyPurge(null, storage, () => pulse)).toBe('storage');
    const broken = {
      postMessage: () => {
        throw new Error('closed');
      },
    };
    expect(announcePrivacyPurge(broken, storage, () => pulse)).toBe('storage');
    expect(storage.setItem).toHaveBeenCalledTimes(2);
    expect(storage.setItem).toHaveBeenCalledWith(LOCAL_PRIVACY_PURGE_STORAGE_KEY, pulse);
  });

  it('ignores unrelated, removed and malformed storage events', () => {
    expect(
      isRemotePrivacyPurgePulse({
        key: LOCAL_PRIVACY_PURGE_STORAGE_KEY,
        newValue: pulse,
      }),
    ).toBe(true);
    expect(isRemotePrivacyPurgePulse({ key: 'other', newValue: pulse })).toBe(false);
    expect(
      isRemotePrivacyPurgePulse({
        key: LOCAL_PRIVACY_PURGE_STORAGE_KEY,
        newValue: null,
      }),
    ).toBe(false);
    expect(
      isRemotePrivacyPurgePulse({
        key: LOCAL_PRIVACY_PURGE_STORAGE_KEY,
        newValue: 'PRIVATE-NOTE',
      }),
    ).toBe(false);
    expect(isRemotePrivacyPurgePulse({ key: null, newValue: null })).toBe(false);
  });

  it('never blocks the caller if both transports fail', () => {
    const broken = {
      postMessage: () => {
        throw new Error('closed');
      },
    };
    const blockedStorage = {
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(announcePrivacyPurge(broken, blockedStorage, () => pulse)).toBe('unavailable');
    expect(announcePrivacyPurge(null, null, () => pulse)).toBe('unavailable');
    expect(announcePrivacyPurge(null, blockedStorage, () => 'not-a-uuid')).toBe('unavailable');
  });
});
