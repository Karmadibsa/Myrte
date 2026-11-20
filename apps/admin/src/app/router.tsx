import { useState } from 'react';
import { createBrowserRouter, Link, Outlet, useNavigate } from 'react-router';
import { signOut } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { AdminAal2Gate, AdminRoleGate, useAdminRoles } from '../auth/AdminAal2Gate';
import { SignInPage } from '../pages/SignInPage';
import { MfaPage } from '../pages/MfaPage';
import { OverviewPage } from '../pages/OverviewPage';
import { ParticipantsPage } from '../pages/ParticipantsPage';
import { ParticipantPage } from '../pages/ParticipantPage';
import { H1Page } from '../pages/H1Page';
import { H2Page } from '../pages/H2Page';
import { StudyAdminPage } from '../pages/StudyAdminPage';
import { TechnicalPage } from '../pages/TechnicalPage';
import { ExportsPage } from '../pages/ExportsPage';
import { AdminSettingsPage } from '../pages/AdminSettingsPage';

function RoleAwareHome() {
  const roles = useAdminRoles();
  if (roles.includes('researcher_admin')) return <OverviewPage />;
  return <TechnicalPage />;
}

function Shell() {
  const roles = useAdminRoles();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const researcher = roles.includes('researcher_admin');
  const technical = roles.includes('technical_admin');

  async function onSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError(null);

    try {
      const result = await signOut(supabase);
      if (result.error) {
        setSignOutError('La déconnexion a échoué. Réessayez avant de quitter ce poste.');
        return;
      }
      navigate('/connexion', { replace: true });
    } catch {
      setSignOutError('La déconnexion a échoué. Réessayez avant de quitter ce poste.');
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <main id="main-content">
      <nav aria-label="Administration Myrte">
        <Link to="/">Accueil</Link>
        {researcher ? (
          <>
            {' · '}
            <Link to="/participants">Participants</Link>
            {' · '}
            <Link to="/h1">H1</Link>
            {' · '}
            <Link to="/h2">H2</Link>
            {' · '}
            <Link to="/etude">Étude</Link>
            {' · '}
            <Link to="/exports">Exports</Link>
          </>
        ) : null}
        {technical ? (
          <>
            {' · '}
            <Link to="/technique">Technique</Link>
          </>
        ) : null}
        {' · '}
        <Link to="/parametres">Paramètres</Link>
        {' · '}
        <button type="button" onClick={() => void onSignOut()} disabled={signingOut}>
          {signingOut ? 'Déconnexion…' : 'Se déconnecter'}
        </button>
      </nav>
      {signOutError ? <p role="alert">{signOutError}</p> : null}
      <Outlet />
    </main>
  );
}

function NotFoundPage() {
  return (
    <section aria-labelledby="admin-not-found-title">
      <h1 id="admin-not-found-title">Page introuvable</h1>
      <p>Cette adresse ne correspond à aucune page de l’administration Myrte.</p>
      <Link to="/">Retourner à l’accueil de l’administration</Link>
    </section>
  );
}

export const router = createBrowserRouter([
  { path: '/connexion', element: <SignInPage /> },
  { path: '/mfa', element: <MfaPage /> },
  {
    element: (
      <AdminAal2Gate>
        <Shell />
      </AdminAal2Gate>
    ),
    children: [
      { path: '/', element: <RoleAwareHome /> },
      {
        path: '/participants',
        element: (
          <AdminRoleGate role="researcher_admin">
            <ParticipantsPage />
          </AdminRoleGate>
        ),
      },
      {
        path: '/participants/:participantCode',
        element: (
          <AdminRoleGate role="researcher_admin">
            <ParticipantPage />
          </AdminRoleGate>
        ),
      },
      {
        path: '/h1',
        element: (
          <AdminRoleGate role="researcher_admin">
            <H1Page />
          </AdminRoleGate>
        ),
      },
      {
        path: '/h2',
        element: (
          <AdminRoleGate role="researcher_admin">
            <H2Page />
          </AdminRoleGate>
        ),
      },
      {
        path: '/etude',
        element: (
          <AdminRoleGate role="researcher_admin">
            <StudyAdminPage />
          </AdminRoleGate>
        ),
      },
      {
        path: '/exports',
        element: (
          <AdminRoleGate role="researcher_admin">
            <ExportsPage />
          </AdminRoleGate>
        ),
      },
      {
        path: '/technique',
        element: (
          <AdminRoleGate role="technical_admin">
            <TechnicalPage />
          </AdminRoleGate>
        ),
      },
      { path: '/parametres', element: <AdminSettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
