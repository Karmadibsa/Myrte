import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { supabase } from './supabase';
import {
  isCurrentPrivateSession,
  visiblePrivateRead,
  type PrivateReadState,
} from './private-read-state';

/**
 * Account/session-scoped read-only RPC. The caller must supply a stable
 * useCallback loader and select a public error-message function.
 * Nothing is cached in localStorage or exported outside React state.
 */
export function usePrivateRead<T>(load: () => Promise<T>, publicError: (cause: unknown) => string) {
  const { user, session } = useAuth();
  const ownerId = user?.id ?? null;
  const [attempt, setAttempt] = useState(0);
  const [stored, setStored] = useState<PrivateReadState<T>>({
    ownerId: null,
    authSession: null,
    attempt: -1,
    phase: 'loading',
    data: null,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    if (!ownerId || !session)
      return () => {
        cancelled = true;
      };

    const authSession = session;
    const scope = { ownerId, accessToken: session.access_token };
    const sameAuth = async () => {
      if (cancelled) return false;
      const current = await supabase.auth.getSession();
      return !cancelled && !current.error && isCurrentPrivateSession(scope, current.data.session);
    };

    setStored({
      ownerId,
      authSession,
      attempt,
      phase: 'loading',
      data: null,
      error: null,
    });

    void (async () => {
      try {
        if (!(await sameAuth())) {
          if (!cancelled)
            setStored({
              ownerId,
              authSession,
              attempt,
              phase: 'error',
              data: null,
              error: 'La session a changé. Réessayez après reconnexion.',
            });
          return;
        }
        const data = await load();
        if (cancelled) return;
        if (!(await sameAuth())) {
          if (!cancelled)
            setStored({
              ownerId,
              authSession,
              attempt,
              phase: 'error',
              data: null,
              error: 'La session a changé. Réessayez après reconnexion.',
            });
          return;
        }
        setStored({
          ownerId,
          authSession,
          attempt,
          phase: 'ready',
          data,
          error: null,
        });
      } catch (cause) {
        if (!cancelled)
          setStored({
            ownerId,
            authSession,
            attempt,
            phase: 'error',
            data: null,
            error: publicError(cause),
          });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ownerId, session, attempt, load, publicError]);

  return {
    ...visiblePrivateRead(stored, ownerId, session, attempt),
    retry: () => setAttempt((value) => value + 1),
  };
}
