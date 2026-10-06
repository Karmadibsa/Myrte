import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { clearAllLocalData } from '../offline/drafts';

type AuthState = {
  loading: boolean;
  session: Session | null;
  user: User | null;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<AuthState>({ loading: true, session: null, user: null });

  useEffect(() => {
    let active = true;
    let authEventSeen = false;
    let currentUserId: string | null = null;

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      authEventSeen = true;

      const nextUserId = session?.user.id ?? null;
      const accountChanged =
        currentUserId !== null
        && nextUserId !== null
        && currentUserId !== nextUserId;

      if (event === 'SIGNED_OUT' || accountChanged) {
        void clearAllLocalData();
      }

      currentUserId = nextUserId;
      setState({
        loading: false,
        session,
        user: session?.user ?? null,
      });
    });

    void supabase.auth.getSession().then(({ data: sessionData }) => {
      if (!active || authEventSeen) return;
      currentUserId = sessionData.session?.user.id ?? null;
      setState({
        loading: false,
        session: sessionData.session,
        user: sessionData.session?.user ?? null,
      });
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
