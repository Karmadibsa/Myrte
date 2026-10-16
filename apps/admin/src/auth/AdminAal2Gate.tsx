import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react';
import { Navigate } from 'react-router';
import {
  getAdminAssuranceLevel,
  getMyAdminRoles,
  type AdminRole,
} from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthProvider';
import {
  currentAdminGate,
  type AdminGatePhase,
  type AdminGateResolution,
} from './admin-gate-state';

const AdminRolesContext = createContext<AdminRole[] | null>(null);

export function useAdminRoles() {
  const roles = useContext(AdminRolesContext);
  if (roles === null) {
    throw new Error('useAdminRoles must be used inside AdminAal2Gate');
  }
  return roles;
}

export function AdminRoleGate({
  role,
  children,
}: PropsWithChildren<{ role: AdminRole }>) {
  const roles = useAdminRoles();
  if (!roles.includes(role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function AdminAal2Gate({ children }: PropsWithChildren) {
  const { loading, session, user } = useAuth();
  const [resolution, setResolution] = useState<AdminGateResolution>({
    userId: null,
    authSession: null,
    phase: 'loading',
    roles: [],
  });

  useEffect(() => {
    let cancelled = false;
    if (loading || !user || !session) {
      setResolution({ userId: null, authSession: null, phase: 'loading', roles: [] });
      return () => { cancelled = true; };
    }

    const userId = user.id;
    const authSession = session;
    const update = (phase: AdminGatePhase, roles: AdminRole[] = []) => {
      if (!cancelled) setResolution({ userId, authSession, phase, roles });
    };

    update('loading');
    void (async () => {
      try {
        const assurance = await getAdminAssuranceLevel(supabase);
        if (cancelled) return;

        if (assurance.error || !assurance.data) {
          update('error');
          return;
        }

        if (assurance.data.currentLevel !== 'aal2') {
          update('aal1');
          return;
        }

        const admin = await getMyAdminRoles(supabase);
        if (cancelled) return;

        if (admin.error) {
          update('error');
          return;
        }

        update(admin.roles.length > 0 ? 'allowed' : 'forbidden', admin.roles);
      } catch {
        update('error');
      }
    })();

    return () => { cancelled = true; };
  }, [loading, session, user?.id]);

  if (loading) return <p role="status">Chargement…</p>;
  if (!user || !session) return <Navigate to="/connexion" replace />;

  // Render-time scoping is essential: useEffect cleanup happens AFTER React
  // first renders with another account or refreshed session. Never flash the
  // previous AAL2/rôle authorization before verifying the new credentials.
  const current = currentAdminGate(user.id, session, resolution);
  if (current.phase === 'loading') return <p role="status">Vérification de la sécurité…</p>;
  if (current.phase === 'aal1') return <Navigate to="/mfa" replace />;
  if (current.phase === 'forbidden') return <p role="alert">Ce compte n’a pas de rôle administrateur actif.</p>;
  if (current.phase === 'error') return <p role="alert">Impossible de vérifier les droits administrateur.</p>;

  return <AdminRolesContext.Provider value={current.roles}>
    {children}
  </AdminRolesContext.Provider>;
}
