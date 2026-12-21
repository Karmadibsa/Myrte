import { useEffect, useState } from 'react';
import { InlineNotice } from '@myrte/ui';
import { emailSchema } from '@myrte/domain';
import { resendSignupEmail } from '@myrte/database';
import { appUrl } from '../lib/base-path';
import { supabase } from '../lib/supabase';
import { RESEND_WAIT_SECONDS, resendOutcome, type ResendOutcome } from './confirmation';

/** Renvoi de l'e-mail de confirmation, avec l'attente d'une minute imposée par le serveur. */
export function ResendConfirmation({
  email,
  waitFirst = false,
}: {
  email: string;
  /** Un e-mail vient de partir : le bouton attend déjà. */
  waitFirst?: boolean;
}) {
  const [wait, setWait] = useState(waitFirst ? RESEND_WAIT_SECONDS : 0);
  const [pending, setPending] = useState(false);
  const [outcome, setOutcome] = useState<ResendOutcome | 'invalid' | null>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait(wait - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  async function onResend() {
    if (pending || wait > 0) return;
    const parsed = emailSchema.safeParse(email.trim());
    if (!parsed.success) {
      setOutcome('invalid');
      document.getElementById('email')?.focus();
      return;
    }
    setPending(true);
    setOutcome(null);
    let next: ResendOutcome;
    try {
      const { error } = await resendSignupEmail(supabase, parsed.data, appUrl('/connexion'));
      next = resendOutcome(error);
    } catch {
      next = 'failed';
    }
    setOutcome(next);
    if (next !== 'failed') setWait(RESEND_WAIT_SECONDS);
    setPending(false);
  }

  return (
    <div className="ak-stack">
      {outcome === 'sent' ? (
        <InlineNotice tone="success">
          Si cette adresse attend une confirmation, un nouvel e-mail vient de partir.
        </InlineNotice>
      ) : null}
      {outcome === 'wait' ? (
        <InlineNotice tone="error">
          Un e-mail est déjà parti il y a moins d’une minute. Attendez un peu avant d’en demander un
          autre.
        </InlineNotice>
      ) : null}
      {outcome === 'failed' ? (
        <InlineNotice tone="error">
          L’e-mail n’a pas pu partir. Réessayez dans un instant.
        </InlineNotice>
      ) : null}
      {outcome === 'invalid' ? (
        <InlineNotice tone="error">Saisissez d’abord votre adresse e-mail.</InlineNotice>
      ) : null}
      <button
        type="button"
        className="btn soft big wide"
        disabled={pending || wait > 0}
        onClick={() => void onResend()}
      >
        {pending ? 'Envoi…' : wait > 0 ? `Renvoyer l’e-mail (${wait} s)` : 'Renvoyer l’e-mail'}
      </button>
    </div>
  );
}
