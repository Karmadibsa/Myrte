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

type GateState = 'loading' | 'allowed' | 'aal1' | 'forbidden' | 'error';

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
  const { loading, user } = useAuth();
  const [gate, setGate] = useState<GateState>('loading');
  const [roles, setRoles] = useState<AdminRole[]>([]);

  useEffect(() => {
    let cancelled = false;

    if (loading || !user) {
      setRoles([]);
      setGate('loading');
      return () => {
        cancelled = true;
      };
    }

    setRoles([]);
    setGate('loading');

    void (async () => {
      try {
        const assurance = await getAdminAssuranceLevel(supabase);
        if (cancelled) return;

        if (assurance.error || !assurance.data) {
          setGate('error');
          return;
        }

        if (assurance.data.currentLevel !== 'aal2') {
          setGate('aal1');
          return;
        }

        const admin = await getMyAdminRoles(supabase);
        if (cancelled) return;

        if (admin.error) {
          setGate('error');
          return;
        }

        setRoles(admin.roles);
        setGate(admin.roles.length > 0 ? 'allowed' : 'forbidden');
      } catch {
        if (!cancelled) setGate('error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loading, user?.id]);

  if (loading) return <p role="status">Chargement…</p>;
  if (!user) return <Navigate to="/connexion" replace />;
  if (gate === 'loading') return <p role="status">Vérification de la sécurité…</p>;
  if (gate === 'aal1') return <Navigate to="/mfa" replace />;
  if (gate === 'forbidden') return <p role="alert">Ce compte n’a pas de rôle administrateur actif.</p>;
  if (gate === 'error') return <p role="alert">Impossible de vérifier les droits administrateur.</p>;

  return <AdminRolesContext.Provider value={roles}>
    {children}
  </AdminRolesContext.Provider>;
}
