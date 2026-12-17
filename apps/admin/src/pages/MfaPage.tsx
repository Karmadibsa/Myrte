import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Navigate, useNavigate } from 'react-router';
import {
  enrollTotpFactor,
  getAdminAssuranceLevel,
  listMfaFactors,
  unenrollMfaFactor,
  verifyTotpFactor,
} from '@myrte/database';
import { MoonIcon, MyrteFlower, SunIcon } from '@myrte/ui';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '@myrte/domain';
import { useAuth } from '../auth/AuthProvider';
import { useAdminTheme } from '../app/useAdminTheme';
import { safeMfaQrCodeSrc } from '../auth/mfa-qr';
import {
  isCurrentMfaPageScope,
  isSameMfaPreparationSession,
  nextMfaPageScope,
  type MfaPageScope,
} from '../auth/mfa-page-scope';

type Enrollment = {
  factorId: string;
  qrCode: string;
  secret: string;
};

type ReadyState =
  | { kind: 'loading' }
  | { kind: 'verify'; factorId: string }
  | { kind: 'enroll'; enrollment: Enrollment }
  | { kind: 'error' };

function MfaAuthShell({ children }: { children: ReactNode }) {
  const { theme, toggle } = useAdminTheme();

  return (
    <div className="mv admin-auth" data-theme={theme}>
      <main id="main-content" className="admin-auth-card glass pad">
        <div
          className="admin-auth-brand"
          style={{ justifyContent: 'space-between', width: '100%' }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <MyrteFlower size={32} />
            <span>Myrte · Administration</span>
          </span>
          <button
            type="button"
            className="iconbtn"
            onClick={toggle}
            aria-label={theme === 'dark' ? 'Passer en thème clair' : 'Passer en thème sombre'}
          >
            {theme === 'dark' ? (
              <SunIcon className="ic" size={18} />
            ) : (
              <MoonIcon className="ic" size={18} />
            )}
          </button>
        </div>
        {children}
      </main>
    </div>
  );
}

export function MfaPage() {
  const { loading, session, user } = useAuth();
  const [scope, setScope] = useState<MfaPageScope>({
    userId: null,
    authSession: null,
    revision: 0,
  });

  useEffect(() => {
    setScope((previous) => nextMfaPageScope(previous, user?.id ?? null, session));
  }, [user?.id, session]);

  if (loading)
    return (
      <MfaAuthShell>
        <p role="status">Chargement…</p>
      </MfaAuthShell>
    );
  if (!user || !session) return <Navigate to="/connexion" replace />;
  // Hide the old QR/secret synchronously on the FIRST render after a changed
  // account OR refreshed session, before the effect installs the new child.
  if (!isCurrentMfaPageScope(scope, user.id, session)) {
    return (
      <MfaAuthShell>
        <p role="status">Préparation du deuxième facteur…</p>
      </MfaAuthShell>
    );
  }
  return (
    <MfaAuthShell>
      <AccountMfaPage key={scope.revision} userId={user.id} authSession={session} />
    </MfaAuthShell>
  );
}

function AccountMfaPage({ userId, authSession }: { userId: string; authSession: Session }) {
  const navigate = useNavigate();
  const mountedRef = useRef(false);
  const [retryVersion, setRetryVersion] = useState(0);
  const [state, setState] = useState<ReadyState>({ kind: 'loading' });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setState({ kind: 'loading' });
    setError(null);

    // A former instance must not unenroll a factor or create an enrollment
    // using another account's refreshed Supabase authentication context.
    const requireOriginalSession = async () => {
      if (cancelled) return false;
      const current = await supabase.auth.getSession();
      if (cancelled) return false;
      if (
        current.error ||
        !isSameMfaPreparationSession(userId, authSession.access_token, current.data.session)
      ) {
        setError('La session a changé. Reconnectez-vous avant de poursuivre.');
        setState({ kind: 'error' });
        return false;
      }
      return true;
    };

    void (async () => {
      try {
        const aal = await getAdminAssuranceLevel(supabase);
        if (cancelled || !(await requireOriginalSession())) return;

        if (aal.error || !aal.data) {
          setError('Impossible de vérifier le niveau d’authentification actuel.');
          setState({ kind: 'error' });
          return;
        }

        if (aal.data.currentLevel === 'aal2') {
          navigate('/', { replace: true });
          return;
        }

        const factors = await listMfaFactors(supabase);
        if (cancelled || !(await requireOriginalSession())) return;

        if (factors.error || !factors.data) {
          setState({ kind: 'error' });
          return;
        }

        const verifiedTotp = factors.data.totp?.find((factor) => factor.status === 'verified');
        if (verifiedTotp) {
          setState({ kind: 'verify', factorId: verifiedTotp.id });
          return;
        }

        const abandonedTotp =
          factors.data.totp?.filter((factor) => factor.status !== 'verified') ?? [];

        for (const factor of abandonedTotp) {
          if (!(await requireOriginalSession())) return;
          const cleanup = await unenrollMfaFactor(supabase, factor.id);
          if (cancelled || !(await requireOriginalSession())) return;
          if (cleanup.error) {
            setError('Un ancien enrôlement MFA incomplet n’a pas pu être nettoyé.');
            setState({ kind: 'error' });
            return;
          }
        }

        if (!(await requireOriginalSession())) return;
        const enrollment = await enrollTotpFactor(supabase);

        // Never run a compensating unenroll under a possibly switched user.
        // An incomplete enrollment is cleaned on the next authenticated MFA
        // visit, after checking the original account and session first.
        if (cancelled || !(await requireOriginalSession())) return;

        if (enrollment.error || !enrollment.data?.totp) {
          setState({ kind: 'error' });
          return;
        }

        setState({
          kind: 'enroll',
          enrollment: {
            factorId: enrollment.data.id,
            qrCode: enrollment.data.totp.qr_code,
            secret: enrollment.data.totp.secret,
          },
        });
      } catch (cause) {
        if (cancelled) return;
        setError(publicErrorMessage(cause, 'mfa'));
        setState({ kind: 'error' });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authSession, navigate, retryVersion, userId]);
  if (state.kind === 'loading') return <p role="status">Préparation du deuxième facteur…</p>;
  if (state.kind === 'error')
    return (
      <section>
        <h1>Authentification renforcée</h1>
        <p role="alert">{error ?? 'Impossible de préparer l’authentification renforcée.'}</p>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setState({ kind: 'loading' });
            setRetryVersion((version) => version + 1);
          }}
        >
          Réessayer
        </button>
      </section>
    );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    setError(null);
    const code = String(new FormData(event.currentTarget).get('code') ?? '').replace(/\s/g, '');

    if (!/^\d{6}$/.test(code)) {
      setError('Saisissez le code à 6 chiffres de votre application d’authentification.');
      return;
    }

    if (state.kind !== 'verify' && state.kind !== 'enroll') return;

    const factorId = state.kind === 'verify' ? state.factorId : state.enrollment.factorId;

    setPending(true);
    try {
      const before = await supabase.auth.getSession();
      if (!mountedRef.current) return;
      if (
        before.error ||
        !isSameMfaPreparationSession(userId, authSession.access_token, before.data.session)
      ) {
        setError('La session a changé. Reconnectez-vous avant de vérifier le code.');
        setState({ kind: 'error' });
        return;
      }
      const verified = await verifyTotpFactor(supabase, factorId, code);

      if (!mountedRef.current) return;
      if (verified.error) {
        setError('Code invalide ou expiré.');
        return;
      }

      // The verify request can finish after a cross-tab sign-out or switch.
      // A successful challenge for an old user must not navigate this account.
      const current = await supabase.auth.getSession();
      if (!mountedRef.current) return;
      if (current.error || current.data.session?.user.id !== userId) {
        setError('La session a changé. Reconnectez-vous avant de vérifier le code.');
        setState({ kind: 'error' });
        return;
      }
      navigate('/', { replace: true });
    } catch (cause) {
      if (mountedRef.current) setError(publicErrorMessage(cause, 'mfa'));
    } finally {
      if (mountedRef.current) setPending(false);
    }
  }

  const qrCodeSrc = state.kind === 'enroll' ? safeMfaQrCodeSrc(state.enrollment.qrCode) : null;

  return (
    <section aria-labelledby="mfa-title">
      <h1 id="mfa-title">Authentification renforcée</h1>
      {state.kind === 'enroll' ? (
        <>
          <p>
            Ajoutez Myrte Admin dans votre application d’authentification, puis saisissez le code
            généré.
          </p>
          {qrCodeSrc ? (
            <img src={qrCodeSrc} alt="QR code pour configurer le deuxième facteur Myrte Admin" />
          ) : (
            <p>Le QR code n’a pas pu être affiché. Utilisez la clé manuelle ci-dessous.</p>
          )}
          <p>
            Clé manuelle : <code>{state.enrollment.secret}</code>
          </p>
        </>
      ) : (
        <p>Saisissez le code généré par votre application d’authentification.</p>
      )}
      <form onSubmit={onSubmit} noValidate aria-busy={pending}>
        <label htmlFor="mfa-code">Code à 6 chiffres</label>
        <input
          id="mfa-code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          required
        />
        {error ? <p role="alert">{error}</p> : null}
        <button type="submit" disabled={pending}>
          {pending ? 'Vérification…' : 'Vérifier'}
        </button>
      </form>
    </section>
  );
}
