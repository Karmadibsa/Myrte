import { describe, expect, it } from 'vitest';
import { safeMfaQrCodeSrc } from './mfa-qr';

describe('safeMfaQrCodeSrc', () => {
  it('keeps Supabase SVG data URLs unchanged', () => {
    const value = 'data:image/svg+xml;utf8,%3Csvg%3E%3C/svg%3E';
    expect(safeMfaQrCodeSrc(value)).toBe(value);
  });

  it('encodes a raw SVG fallback as a data URL', () => {
    const result = safeMfaQrCodeSrc('<svg><rect /></svg>');
    expect(result).toMatch(/^data:image\/svg\+xml;utf8,/);
    expect(result).toContain('%3Csvg%3E');
  });

  it('rejects external or script-like QR sources', () => {
    expect(safeMfaQrCodeSrc('https://example.test/qr.svg')).toBeNull();
    expect(safeMfaQrCodeSrc('javascript:alert(1)')).toBeNull();
  });
});
