import { useEffect, useState } from 'react';
import { publicErrorMessage } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthProvider';
import {
  isCurrentAdminRequestScope,
  type AdminRequestScope,
} from './admin-request-scope';
import { visibleAdminRead, type AdminReadState } from './admin-read-state';

/**
 * A small shared loader for read-only admin RPCs. Callers supply a stable
 * useCallback loader and throw the RPC's error when non-null.
 * Auth/RLS remains authoritative; this prevents displaying late client data.
 */
export function useAdminRead<T>(load: () => Promise<T>) {
  const { user, session } = useAuth();
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<AdminReadState<T>>({
    userId: null, authSession: null, phase: 'loading', data: null, error: null,
  });

  useEffect(() => {
    let cancelled = false;
    if (!user || !session) return () => { cancelled = true; };

    const scope: AdminRequestScope = {
      userId: user.id,
      accessToken: session.access_token,
    };
    const authSession = session;
    const fail = (message: string) => {
      if (!cancelled) setState({
        userId: scope.userId, authSession, phase: 'error',
        data: null, error: message,
      });
    };
    setState({
      userId: scope.userId, authSession, phase: 'loading',
      data: null, error: null,
    });

    void (async () => {
      try {
        const before = await supabase.auth.getSession();
        if (cancelled) return;
        if (before.error || !isCurrentAdminRequestScope(scope, before.data.session)) {
          fail('La session a changé. Rechargez les données après reconnexion.');
          return;
        }
        const data = await load();
        if (cancelled) return;
        const after = await supabase.auth.getSession();
        if (cancelled) return;
        if (after.error || !isCurrentAdminRequestScope(scope, after.data.session)) {
          fail('La session a changé. Rechargez les données après reconnexion.');
          return;
        }
        setState({
          userId: scope.userId, authSession, phase: 'ready', data, error: null,
        });
      } catch (cause) {
        fail(publicErrorMessage(cause, 'administration'));
      }
    })();

    return () => { cancelled = true; };
  }, [user?.id, session, revision, load]);

  return {
    ...visibleAdminRead(user?.id ?? null, session, state),
    retry: () => setRevision((value) => value + 1),
  };
}
