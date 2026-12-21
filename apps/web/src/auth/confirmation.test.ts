import { describe, expect, it } from 'vitest';
import { isEmailNotConfirmed, isExpiredLinkHash, resendOutcome } from './confirmation';

describe('confirmation de l’adresse e-mail', () => {
  it('distingue envoyé, trop tôt et échec', () => {
    expect(resendOutcome(null)).toBe('sent');
    expect(resendOutcome({ status: 429 })).toBe('wait');
    expect(resendOutcome({ code: 'over_email_send_rate_limit' })).toBe('wait');
    expect(resendOutcome({ status: 500 })).toBe('failed');
  });

  it('reconnaît une adresse non confirmée', () => {
    expect(isEmailNotConfirmed({ code: 'email_not_confirmed', status: 400 })).toBe(true);
    expect(isEmailNotConfirmed({ code: 'invalid_credentials', status: 400 })).toBe(false);
  });

  it('reconnaît un lien expiré, et lui seul', () => {
    expect(isExpiredLinkHash('#error=access_denied&error_code=otp_expired')).toBe(true);
    expect(isExpiredLinkHash('#invite=abc')).toBe(false);
    expect(isExpiredLinkHash('')).toBe(false);
  });
});
