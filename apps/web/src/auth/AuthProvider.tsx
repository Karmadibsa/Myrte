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
import {
  clearAllLocalData,
  getRemotePrivacyPurgeState,
  LOCAL_PRIVACY_PURGE_EVENT,
} from '../offline/drafts';
import {
  isPrivacyCleanupLocked,
  persistPrivacyCleanupLock,
  PRIVACY_CLEANUP_LOCK_KEY,
} from '../offline/privacy-cleanup-lock';

type AuthState = {
  loading: boolean;
  session: Session | null;
  user: User | null;
  privacyCleanupFailed: boolean;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<AuthState>(() => ({
    loading: !isPrivacyCleanupLocked(),
    session: null,
    user: null,
    privacyCleanupFailed: isPrivacyCleanupLocked(),
  }));

  useEffect(() => {
    let active = true;
    let authEventSeen = false;
    let currentUserId: string | null = null;
    let transitionId = 0;
    let cleanupPending = false;
    let cleanupFailed = false;
    let cleanupChain: Promise<void> = Promise.resolve();

    function failClosed() {
      cleanupFailed = true;
      ++transitionId;
      persistPrivacyCleanupLock();
      setState({ loading: false, session: null, user: null, privacyCleanupFailed: true });
    }

    function suspendUnverifiedRemoteSession() {
      // IndexedDB was successfully purged, but Auth could not be verified.
      // Do not restore stale routes, and do not claim the cleanup failed:
      // a transient Auth lookup error does not justify a durable site lock.
      if (getRemotePrivacyPurgeState().failed || isPrivacyCleanupLocked()) {
        failClosed();
        return;
      }
      setState({ loading: false, session: null, user: null, privacyCleanupFailed: false });
    }

    function publishSession(session: Session | null, mustClean: boolean) {
      const version = ++transitionId;
      const nextUserId = session?.user.id ?? null;
      currentUserId = nextUserId;

      // Another tab can request IndexedDB deletion without a corresponding
      // Supabase Auth event. Never show any account during that deletion.
      const remotePurge = getRemotePrivacyPurgeState();
      if (remotePurge.failed || isPrivacyCleanupLocked()) {
        failClosed();
        return;
      }
      if (remotePurge.pending > 0) {
        setState({ loading: true, session: null, user: null, privacyCleanupFailed: false });
        return;
      }

      if (mustClean || cleanupFailed) {
        cleanupPending = true;
        cleanupFailed = false;
        // No new account becomes visible while the prior account's local
        // drafts or mutations are still being removed. Serializing cleanup
        // also handles SIGNED_OUT immediately followed by SIGNED_IN.
        cleanupChain = cleanupChain.catch(() => {}).then(() => clearAllLocalData());
      }

      if (!cleanupPending) {
        setState({
          loading: false,
          session,
          user: session?.user ?? null,
          privacyCleanupFailed: false,
        });
        return;
      }

      setState({
        loading: true,
        session: null,
        user: null,
        privacyCleanupFailed: false,
      });
      void cleanupChain.then(
        () => {
          if (!active || transitionId !== version) return;
          cleanupPending = false;
          if (isPrivacyCleanupLocked()) {
            failClosed();
            return;
          }
          cleanupFailed = false;
          setState({
            loading: false,
            session,
            user: session?.user ?? null,
            privacyCleanupFailed: false,
          });
        },
        () => {
          if (!active || transitionId !== version) return;
          cleanupPending = false;
          failClosed();
          // Do not expose the next account over an uncleared local cache.
        },
      );
    }

    function onRemotePrivacyPurge() {
      const purge = getRemotePrivacyPurgeState();
      // Invalidate any pre-purge Auth or cleanup response before it can
      // re-enable protected routes.
      const version = ++transitionId;
      if (purge.failed || isPrivacyCleanupLocked()) {
        failClosed();
        return;
      }
      setState({ loading: true, session: null, user: null, privacyCleanupFailed: false });
      if (purge.pending > 0) return;

      // The remote deletion completed. Recheck Auth rather than restoring
      // a session object captured before another tab switched accounts.
      void supabase.auth
        .getSession()
        .then(({ data, error }) => {
          if (!active || version !== transitionId) return;
          if (error) {
            suspendUnverifiedRemoteSession();
            return;
          }
          // React to the currently observed account, not a session captured
          // before the cross-tab purge began. If it changed, clean again before
          // showing any private route.
          const switchedAccount = currentUserId !== null && data.session?.user.id !== currentUserId;
          publishSession(data.session, switchedAccount);
        })
        .catch(() => {
          if (!active || version !== transitionId) return;
          suspendUnverifiedRemoteSession();
        });
    }

    function onPrivacyLockStorage(event: StorageEvent) {
      if (
        (event.key === PRIVACY_CLEANUP_LOCK_KEY || event.key === null) &&
        isPrivacyCleanupLocked()
      )
        failClosed();
    }

    window.addEventListener('storage', onPrivacyLockStorage);
    window.addEventListener(LOCAL_PRIVACY_PURGE_EVENT, onRemotePrivacyPurge);
    if (getRemotePrivacyPurgeState().pending > 0 || getRemotePrivacyPurgeState().failed) {
      onRemotePrivacyPurge();
    }

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      authEventSeen = true;

      const nextUserId = session?.user.id ?? null;
      const accountChanged =
        currentUserId !== null && nextUserId !== null && currentUserId !== nextUserId;

      publishSession(session, event === 'SIGNED_OUT' || accountChanged);
    });

    void supabase.auth
      .getSession()
      .then(({ data: sessionData }) => {
        if (!active || authEventSeen) return;
        publishSession(sessionData.session, false);
      })
      .catch(() => {
        if (!active || authEventSeen) return;
        if (isPrivacyCleanupLocked()) {
          failClosed();
          return;
        }
        setState({
          loading: false,
          session: null,
          user: null,
          privacyCleanupFailed: false,
        });
      });

    return () => {
      active = false;
      window.removeEventListener('storage', onPrivacyLockStorage);
      window.removeEventListener(LOCAL_PRIVACY_PURGE_EVENT, onRemotePrivacyPurge);
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(() => state, [state]);
  if (state.privacyCleanupFailed) {
    return (
      <main id="main-content">
        <h1>Impossible de sécuriser les données locales</h1>
        <p role="alert">
          Le nettoyage des données de la session précédente a échoué. Pour protéger la
          confidentialité de vos saisies, Myrte bloque l’accès jusqu’à ce que les données du site
          soient effacées depuis le navigateur.
        </p>
      </main>
    );
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
