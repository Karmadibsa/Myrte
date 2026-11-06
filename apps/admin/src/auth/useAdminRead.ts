import { useEffect, useState } from 'react';
import { publicErrorMessage } from '@myrte/domain';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthProvider';
import { isCurrentAdminRequestScope, type AdminRequestScope } from './admin-request-scope';
import { visibleAdminRead, type AdminReadState } from './admin-read-state';

/**
 * Read-only admin RPC loader. The caller supplies a stable (useCallback)
 * function and a non-secret requestKey whenever the query changes.
 *
 * Only the exact account + session + query + generation can render a result.
 * Auth, AAL2, role checks and SQL RLS remain authoritative.
 */
export function useAdminRead<T>(load: () => Promise<T>, requestKey = '') {
  const { user, session } = useAuth();
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<AdminReadState<T>>({
    userId: null,
    authSession: null,
    requestKey: '',
    requestRevision: -1,
    phase: 'loading',
    data: null,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    if (!user || !session)
      return () => {
        cancelled = true;
      };

    const scope: AdminRequestScope = {
      userId: user.id,
      accessToken: session.access_token,
    };
    const authSession = session;
    const fail = (message: string) => {
      if (!cancelled)
        setState({
          userId: scope.userId,
          authSession,
          requestKey,
          requestRevision: revision,
          phase: 'error',
          data: null,
          error: message,
        });
    };
    setState({
      userId: scope.userId,
      authSession,
      requestKey,
      requestRevision: revision,
      phase: 'loading',
      data: null,
      error: null,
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
          userId: scope.userId,
          authSession,
          requestKey,
          requestRevision: revision,
          phase: 'ready',
          data,
          error: null,
        });
      } catch (cause) {
        fail(publicErrorMessage(cause, 'administration'));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user?.id, session, revision, requestKey, load]);

  return {
    ...visibleAdminRead(user?.id ?? null, session, state, requestKey, revision),
    retry: () => setRevision((value) => value + 1),
  };
}
