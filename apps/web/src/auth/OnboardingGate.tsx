import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { getMyProfile } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { postAuthDestinationFromLocation, safePostAuthDestination } from './redirect';

type OnboardingState = 'loading' | 'pending' | 'complete' | 'error';

function useOnboardingState() {
  const [state, setState] = useState<OnboardingState>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setState('loading');
    setError(null);

    void getMyProfile(supabase).then((result) => {
      if (!active) return;
      if (result.error) {
        setError(publicErrorMessage(result.error, 'onboarding'));
        setState('error');
        return;
      }

      const profile = result.data as { onboarding_completed_at?: string | null } | null;
      setState(profile?.onboarding_completed_at ? 'complete' : 'pending');
    }).catch((cause) => {
      if (!active) return;
      setError(publicErrorMessage(cause, 'onboarding'));
      setState('error');
    });

    return () => { active = false; };
  }, [attempt]);

  return { state, error, retry: () => setAttempt((previous) => previous + 1) };
}

export function RequireOnboardingComplete() {
  const { state, error, retry } = useOnboardingState();
  const location = useLocation();

  if (state === 'loading') return <p role="status">Chargement du profil…</p>;
  if (state === 'error') return <div>
    <p role="alert">{error ?? 'Impossible de vérifier le profil.'}</p>
    <button type="button" onClick={retry}>Réessayer la vérification</button>
  </div>;
  if (state === 'pending') return <Navigate to="/onboarding" replace state={{ returnTo: postAuthDestinationFromLocation(location) }} />;
  return <Outlet />;
}

export function RequireOnboardingPending() {
  const { state, error, retry } = useOnboardingState();
  const location = useLocation();

  if (state === 'loading') return <p role="status">Chargement du profil…</p>;
  if (state === 'error') return <div>
    <p role="alert">{error ?? 'Impossible de vérifier le profil.'}</p>
    <button type="button" onClick={retry}>Réessayer la vérification</button>
  </div>;
  if (state === 'complete') return <Navigate to={safePostAuthDestination((location.state as { returnTo?: unknown } | null)?.returnTo)} replace />;
  return <Outlet />;
}
