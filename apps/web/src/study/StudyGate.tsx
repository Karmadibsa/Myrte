import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { loadStudyOverview } from './overview';

/** Pages that stay reachable while the initial questionnaire is still to do. */
const OPEN_PATHS = [
  '/etude',
  '/bienvenue/etude',
  '/parametres/donnees',
  '/parametres/confidentialite',
];

export const isOpenWhileInitialDue = (pathname: string) =>
  OPEN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

/**
 * Study participants (both consents given) must answer the initial questionnaire J0
 * before using the app (CDC V2 section 9.2). People outside the study are never
 * affected. If the check fails, the app stays open: a network error must not lock
 * anyone out. The page /etude stays open so that the study can still be left.
 */
export function StudyGate() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [initialDue, setInitialDue] = useState<{
    owner: string;
    path: string;
    open: boolean;
  } | null>(null);
  const owner = user?.id ?? null;

  useEffect(() => {
    if (!owner) return;
    let cancelled = false;
    loadStudyOverview()
      .then((overview) => {
        if (!cancelled)
          setInitialDue({ owner, path: pathname, open: overview.due?.kind === 'initial' });
      })
      .catch(() => {
        if (!cancelled) setInitialDue({ owner, path: pathname, open: false });
      });
    return () => {
      cancelled = true;
    };
  }, [owner, pathname]);

  // A verdict only counts for the page it was given on: right after sending the
  // questionnaire, an older verdict must not send the person back to it.
  const blocked = initialDue?.owner === owner && initialDue.path === pathname && initialDue.open;
  if (blocked && !isOpenWhileInitialDue(pathname)) {
    return <Navigate to="/etude/questionnaire" replace />;
  }
  return <Outlet />;
}
