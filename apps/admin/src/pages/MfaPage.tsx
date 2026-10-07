import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import {
  enrollTotpFactor,
  getAdminAssuranceLevel,
  listMfaFactors,
  unenrollMfaFactor,
  verifyTotpFactor,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import { safeMfaQrCodeSrc } from '../auth/mfa-qr';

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

export function MfaPage() {
  const { loading, user } = useAuth();
  const navigate = useNavigate();
  const startedForUser = useRef<string | null>(null);
  const [state, setState] = useState<ReadyState>({ kind: 'loading' });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;

    if (loading || !user) {
      startedForUser.current = null;
      setState({ kind: 'loading' });
      setError(null);
      return () => {
        cancelled = true;
      };
    }

    if (startedForUser.current === user.id) {
      return () => {
        cancelled = true;
      };
    }

    startedForUser.current = user.id;
    setState({ kind: 'loading' });
    setError(null);

    void (async () => {
      try {
        const aal = await getAdminAssuranceLevel(supabase);
        if (cancelled) return;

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
        if (cancelled) return;

        if (factors.error || !factors.data) {
          setState({ kind: 'error' });
          return;
        }

        const verifiedTotp = factors.data.totp?.find(
          (factor) => factor.status === 'verified',
        );
        if (verifiedTotp) {
          setState({ kind: 'verify', factorId: verifiedTotp.id });
          return;
        }

        const abandonedTotp = factors.data.totp?.filter(
          (factor) => factor.status !== 'verified',
        ) ?? [];

        for (const factor of abandonedTotp) {
          const cleanup = await unenrollMfaFactor(supabase, factor.id);
          if (cancelled) return;
          if (cleanup.error) {
            setError('Un ancien enrôlement MFA incomplet n’a pas pu être nettoyé.');
            setState({ kind: 'error' });
            return;
          }
        }

        const enrollment = await enrollTotpFactor(supabase);

        if (cancelled) {
          if (!enrollment.error && enrollment.data?.id) {
            void unenrollMfaFactor(supabase, enrollment.data.id);
          }
          return;
        }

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
        setError(cause instanceof Error ? cause.message : 'mfa_prepare_failed');
        setState({ kind: 'error' });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loading, navigate, user?.id]);

  if (loading) return <p role="status">Chargement…</p>;
  if (!user) return <Navigate to="/connexion" replace />;
  if (state.kind === 'loading') return <p role="status">Préparation du deuxième facteur…</p>;
  if (state.kind === 'error') return <section>
    <h1>Authentification renforcée</h1>
    <p role="alert">{error ?? 'Impossible de préparer l’authentification renforcée.'}</p>
    <button type="button" onClick={() => {
      startedForUser.current=null;
      setError(null);
      setState({kind:'loading'});
    }}>Réessayer</button>
  </section>;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(pending)return;

    setError(null);
    const code = String(
      new FormData(event.currentTarget).get('code') ?? '',
    ).replace(/\s/g, '');

    if (!/^\d{6}$/.test(code)) {
      setError('Saisissez le code à 6 chiffres de votre application d’authentification.');
      return;
    }

    if (state.kind !== 'verify' && state.kind !== 'enroll') return;

    const factorId =
      state.kind === 'verify'
        ? state.factorId
        : state.enrollment.factorId;

    setPending(true);
    try {
      const verified = await verifyTotpFactor(supabase, factorId, code);

      if (verified.error) {
        setError('Code invalide ou expiré.');
        return;
      }

      navigate('/', { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'mfa_verify_failed');
    } finally {
      setPending(false);
    }
  }

  const qrCodeSrc =
    state.kind === 'enroll'
      ? safeMfaQrCodeSrc(state.enrollment.qrCode)
      : null;

  return (
    <section aria-labelledby="mfa-title">
      <h1 id="mfa-title">Authentification renforcée</h1>
      {state.kind === 'enroll' ? (
        <>
          <p>Ajoutez Myrte Admin dans votre application d’authentification, puis saisissez le code généré.</p>
          {qrCodeSrc ? (
            <img
              src={qrCodeSrc}
              alt="QR code pour configurer le deuxième facteur Myrte Admin"
            />
          ) : (
            <p>Le QR code n’a pas pu être affiché. Utilisez la clé manuelle ci-dessous.</p>
          )}
          <p>Clé manuelle : <code>{state.enrollment.secret}</code></p>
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
