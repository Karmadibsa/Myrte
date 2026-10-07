import { describe, expect, it } from 'vitest';
import { bytesToBase64Url, urlBase64ToUint8Array } from './push-codec';

describe('Push Base64URL helpers', () => {
  it('encodes bytes with URL-safe Base64 alphabet and no padding', () => {
    const bytes = Uint8Array.from([251, 255, 239, 254]);
    expect(bytesToBase64Url(bytes.buffer)).toBe('-__v_g');
  });

  it('round-trips a URL-safe VAPID key payload', () => {
    const original = Uint8Array.from([
      4, 85, 170, 16, 32, 64, 128, 250, 251, 252, 253, 254, 255,
    ]);
    const encoded = bytesToBase64Url(original.buffer);
    const decoded = urlBase64ToUint8Array(encoded);

    expect([...decoded]).toEqual([...original]);
    expect(encoded).not.toMatch(/[+/=]/);
  });
});
