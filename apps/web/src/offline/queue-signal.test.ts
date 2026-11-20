import { describe, expect, it, vi } from 'vitest';
import {
  isLocalQueueStoragePulse,
  LOCAL_QUEUE_STORAGE_KEY,
  publishQueueChange,
} from './queue-signal';

const pulse = '11111111-1111-4111-8111-111111111111';

describe('privacy-safe offline queue invalidation between tabs', () => {
  it('notifies both transports when both are available', () => {
    const channel = { postMessage: vi.fn() };
    const storage = { setItem: vi.fn() };
    expect(publishQueueChange(channel, storage, () => pulse)).toBe('both');
    expect(channel.postMessage).toHaveBeenCalledWith('changed');
    expect(storage.setItem).toHaveBeenCalledWith(LOCAL_QUEUE_STORAGE_KEY, pulse);
    expect(channel.postMessage).toHaveBeenCalledTimes(1);
    expect(storage.setItem).toHaveBeenCalledTimes(1);
  });

  it('still notifies a storage-only tab if BroadcastChannel is unavailable', () => {
    const storage = { setItem: vi.fn() };
    expect(publishQueueChange(null, storage, () => pulse)).toBe('storage');
    expect(
      publishQueueChange(
        {
          postMessage: () => {
            throw new Error('synthetic closed channel');
          },
        },
        storage,
        () => pulse,
      ),
    ).toBe('storage');
    expect(storage.setItem).toHaveBeenCalledTimes(2);
  });

  it('still notifies via BroadcastChannel when storage is restricted', () => {
    const channel = { postMessage: vi.fn() };
    expect(publishQueueChange(channel, null, () => pulse)).toBe('channel');
    expect(
      publishQueueChange(
        channel,
        {
          setItem: () => {
            throw new Error('synthetic storage denial');
          },
        },
        () => pulse,
      ),
    ).toBe('channel');
    expect(channel.postMessage).toHaveBeenCalledTimes(2);
  });

  it('never prevents an existing local write when both transports fail', () => {
    expect(publishQueueChange(null, null, () => pulse)).toBe('unavailable');
    expect(
      publishQueueChange(
        {
          postMessage: () => {
            throw new Error('synthetic closed channel');
          },
        },
        {
          setItem: () => {
            throw new Error('synthetic storage denial');
          },
        },
        () => pulse,
      ),
    ).toBe('unavailable');
    expect(publishQueueChange(null, { setItem: vi.fn() }, () => 'private text')).toBe(
      'unavailable',
    );
  });

  it('accepts only the fixed key and a non-sensitive opaque UUID', () => {
    expect(isLocalQueueStoragePulse({ key: LOCAL_QUEUE_STORAGE_KEY, newValue: pulse })).toBe(true);
    expect(isLocalQueueStoragePulse({ key: 'other', newValue: pulse })).toBe(false);
    expect(isLocalQueueStoragePulse({ key: LOCAL_QUEUE_STORAGE_KEY, newValue: null })).toBe(false);
    expect(
      isLocalQueueStoragePulse({ key: LOCAL_QUEUE_STORAGE_KEY, newValue: 'private notes' }),
    ).toBe(false);
    expect(isLocalQueueStoragePulse({ key: null, newValue: null })).toBe(false);
  });
});
