import { describe, expect, it, vi } from 'vitest';
import {
  announcePrivacyPurge,
  isRemotePrivacyPurgePulse,
  LOCAL_PRIVACY_PURGE_STORAGE_KEY,
} from './privacy-purge-signal';

const pulse = '55555555-5555-4555-8555-555555555555';

describe('cross-tab privacy purge signal fallback', () => {
  it('prefers the content-free BroadcastChannel signal', () => {
    const channel = { postMessage: vi.fn() };
    const storage = { setItem: vi.fn() };
    const createPulse = vi.fn(() => pulse);
    expect(announcePrivacyPurge(channel, storage, createPulse)).toBe('channel');
    expect(channel.postMessage).toHaveBeenCalledTimes(1);
    expect(channel.postMessage).toHaveBeenCalledWith('purge');
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(createPulse).not.toHaveBeenCalled();
  });

  it('falls back to an opaque localStorage pulse when the channel is missing or broken', () => {
    const storage = { setItem: vi.fn() };
    expect(announcePrivacyPurge(null, storage, () => pulse)).toBe('storage');
    expect(storage.setItem).toHaveBeenCalledTimes(1);
    expect(storage.setItem).toHaveBeenCalledWith(
      LOCAL_PRIVACY_PURGE_STORAGE_KEY, pulse,
    );
    const broken = { postMessage: () => { throw new Error('closed'); } };
    expect(announcePrivacyPurge(broken, storage, () => pulse)).toBe('storage');
    expect(storage.setItem).toHaveBeenCalledTimes(2);
  });

  it('ignores irrelevant, erased or malformed storage events', () => {
    expect(isRemotePrivacyPurgePulse({ key: LOCAL_PRIVACY_PURGE_STORAGE_KEY, newValue: pulse })).toBe(true);
    expect(isRemotePrivacyPurgePulse({ key: 'other', newValue: pulse })).toBe(false);
    expect(isRemotePrivacyPurgePulse({ key: LOCAL_PRIVACY_PURGE_STORAGE_KEY, newValue: null })).toBe(false);
    expect(isRemotePrivacyPurgePulse({ key: LOCAL_PRIVACY_PURGE_STORAGE_KEY, newValue: 'private text' })).toBe(false);
    expect(isRemotePrivacyPurgePulse({ key: null, newValue: null })).toBe(false);
  });

  it('never blocks deletion if both notification transports are unavailable', () => {
    const broken = { postMessage: () => { throw new Error('closed'); } };
    const blockedStorage = { setItem: () => { throw new Error('blocked'); } };
    expect(announcePrivacyPurge(broken, blockedStorage, () => pulse)).toBe('unavailable');
    expect(announcePrivacyPurge(null, null, () => pulse)).toBe('unavailable');
    expect(announcePrivacyPurge(null, blockedStorage, () => 'not-a-pulse')).toBe('unavailable');
  });
});
