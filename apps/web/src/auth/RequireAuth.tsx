import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './AuthProvider';
import { postAuthDestinationFromLocation } from './redirect';

export function RequireAuth() {
  const { loading, user } = useAuth();
  const location = useLocation();

  if (loading) return <p role="status">Chargement…</p>;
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
