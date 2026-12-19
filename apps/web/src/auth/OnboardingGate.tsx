import { LoadingState } from '@myrte/ui';
import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { getMyProfile } from '@myrte/database';
import { useAuth } from './AuthProvider';
import { currentOnboardingGateState, type ScopedOnboardingState } from './onboarding-gate-state';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { postAuthDestinationFromLocation, safePostAuthDestination } from './redirect';

function useOnboardingState() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [stored, setStored] = useState<ScopedOnboardingState>({
    userId: null,
    phase: 'loading',
    error: null,
  });
  const [attempt, setAttempt] = useState(0);
  const { phase: state, error } = currentOnboardingGateState(stored, userId);

  useEffect(() => {
    let active = true;
    if (!userId)
      return () => {
        active = false;
      };
    setStored({ userId, phase: 'loading', error: null });

    void getMyProfile(supabase)
      .then((result) => {
        if (!active) return;
        if (result.error) {
          setStored({
            userId,
            phase: 'error',
            error: publicErrorMessage(result.error, 'onboarding'),
          });
          return;
        }

        const profile = result.data as { onboarding_completed_at?: string | null } | null;
        setStored({
          userId,
          phase: profile?.onboarding_completed_at ? 'complete' : 'pending',
          error: null,
        });
      })
      .catch((cause) => {
        if (!active) return;
        setStored({
          userId,
          phase: 'error',
          error: publicErrorMessage(cause, 'onboarding'),
        });
      });

    return () => {
      active = false;
    };
  }, [attempt, userId]);

  return { state, error, retry: () => setAttempt((previous) => previous + 1) };
}

export function RequireOnboardingComplete() {
  const { state, error, retry } = useOnboardingState();
  const location = useLocation();

  if (state === 'loading') return <LoadingState label="Chargement du profil…" />;
  if (state === 'error')
    return (
      <div>
        <p role="alert">{error ?? 'Impossible de vérifier le profil.'}</p>
        <button type="button" onClick={retry}>
          Réessayer la vérification
        </button>
      </div>
    );
  if (state === 'pending')
    return (
      <Navigate
        to="/onboarding"
        replace
        state={{ returnTo: postAuthDestinationFromLocation(location) }}
      />
    );
  return <Outlet />;
}

export function RequireOnboardingPending() {
  const { state, error, retry } = useOnboardingState();
  const location = useLocation();

  if (state === 'loading') return <LoadingState label="Chargement du profil…" />;
  if (state === 'error')
    return (
      <div>
        <p role="alert">{error ?? 'Impossible de vérifier le profil.'}</p>
        <button type="button" onClick={retry}>
          Réessayer la vérification
        </button>
      </div>
    );
  if (state === 'complete')
    return (
      <Navigate
        to={safePostAuthDestination((location.state as { returnTo?: unknown } | null)?.returnTo)}
        replace
      />
    );
  return <Outlet />;
}
