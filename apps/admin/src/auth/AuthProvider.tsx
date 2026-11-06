import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

type AuthState = { loading: boolean; session: Session | null; user: User | null };
const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<AuthState>({ loading: true, session: null, user: null });

  useEffect(() => {
    let active = true;
    let authEventSeen = false;

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      authEventSeen = true;
      setState({
        loading: false,
        session,
        user: session?.user ?? null,
      });
    });

    void supabase.auth
      .getSession()
      .then(({ data: sessionData, error }) => {
        if (!active || authEventSeen) return;
        // A failed initial read is not evidence of a logged-in user. Prefer
        // the public sign-in screen to leaving a perpetual loading state.
        if (error || !sessionData) {
          setState({ loading: false, session: null, user: null });
          return;
        }
        setState({
          loading: false,
          session: sessionData.session,
          user: sessionData.session?.user ?? null,
        });
      })
      .catch(() => {
        if (!active || authEventSeen) return;
        setState({ loading: false, session: null, user: null });
      });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(() => state, [state]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
