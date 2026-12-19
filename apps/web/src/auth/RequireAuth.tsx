import { LoadingState } from '@myrte/ui';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './AuthProvider';
import { postAuthDestinationFromLocation } from './redirect';

export function RequireAuth() {
  const { loading, user } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingState label="Chargement…" />;
  if (!user)
    return (
      <Navigate
        to="/connexion"
        replace
        state={{ from: postAuthDestinationFromLocation(location) }}
      />
    );
  return <Outlet />;
}
