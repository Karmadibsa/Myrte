import { describe, expect, it, vi } from 'vitest';
import { interpretWaitlistResponse, joinWaitlistRemote } from './waitlist-remote';

describe('liste d’attente réelle', () => {
  it('traduit les codes de la fonction join_waitlist', () => {
    expect(interpretWaitlistResponse(200, { ok: true })).toBe('ok');
    expect(interpretWaitlistResponse(400, { code: '22023', message: 'invalid_email' })).toBe(
      'invalid',
    );
    expect(interpretWaitlistResponse(400, { code: '54000', message: 'waitlist_full' })).toBe(
      'full',
    );
    expect(interpretWaitlistResponse(503, null)).toBe('unavailable');
  });
  it('se rabat sur Netlify sans configuration, sans appeler le réseau', async () => {
    const f = vi.fn();
    expect(await joinWaitlistRemote({ email: 'a@b.fr', studyInterest: true }, {}, f)).toBe(
      'unavailable',
    );
    expect(f).not.toHaveBeenCalled();
  });
  it('envoie le consentement, la source landing et l’intérêt pour l’étude', async () => {
    const f = vi.fn(() =>
      Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 })),
    );
    const r = await joinWaitlistRemote(
      { email: 'a@b.fr', studyInterest: true },
      { url: 'https://x.supabase.co', key: 'anon' },
      f as unknown as typeof fetch,
    );
    expect(r).toBe('ok');
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://x.supabase.co/rest/v1/rpc/join_waitlist');
    expect(JSON.parse(init.body as string)).toEqual({
      p_email: 'a@b.fr',
      p_consent: true,
      p_source: 'landing',
      p_study_interest: true,
    });
  });
  it('se rabat sur Netlify si le réseau échoue', async () => {
    const f = vi.fn(() => Promise.reject(new Error('réseau')));
    expect(
      await joinWaitlistRemote(
        { email: 'a@b.fr', studyInterest: false },
        { url: 'https://x.supabase.co', key: 'anon' },
        f as unknown as typeof fetch,
      ),
    ).toBe('unavailable');
  });
});
