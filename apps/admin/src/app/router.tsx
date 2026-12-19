import { useState } from 'react';
import { createBrowserRouter, Link, Outlet, useLocation, useNavigate } from 'react-router';
import { signOut } from '@myrte/database';
import { MoonIcon, MyrteFlower, SunIcon } from '@myrte/ui';
import { IS_DEMO, supabase } from '../lib/supabase';
import { useAdminTheme } from './useAdminTheme';
import { AdminAal2Gate, AdminRoleGate, useAdminRoles } from '../auth/AdminAal2Gate';
import { SignInPage } from '../pages/SignInPage';
import { MfaPage } from '../pages/MfaPage';
import { OverviewPage } from '../pages/OverviewPage';
import { ParticipantsPage } from '../pages/ParticipantsPage';
import { ParticipantPage } from '../pages/ParticipantPage';
import { FunnelPage } from '../pages/FunnelPage';
import { H1Page } from '../pages/H1Page';
import { ParcoursPage } from '../pages/ParcoursPage';
import { ChallengesPage } from '../pages/ChallengesPage';
import { ModerationPage } from '../pages/ModerationPage';
import { WaitlistPage } from '../pages/WaitlistPage';
import { H2Page } from '../pages/H2Page';
import { StudyAdminPage } from '../pages/StudyAdminPage';
import { TechnicalPage } from '../pages/TechnicalPage';
import { ExportsPage } from '../pages/ExportsPage';
import { AdminSettingsPage } from '../pages/AdminSettingsPage';
import { FeedbackTriagePage } from '../pages/FeedbackTriagePage';

function RoleAwareHome() {
  const roles = useAdminRoles();
  if (roles.includes('researcher_admin')) return <OverviewPage />;
  return <TechnicalPage />;
}

type NavAccess = 'all' | 'researcher' | 'any' | 'technical';
const navGroups: ReadonlyArray<{
  title: string;
  items: ReadonlyArray<{ to: string; label: string; access: NavAccess }>;
}> = [
  {
    title: 'Pilotage',
    items: [
      { to: '/', label: 'Accueil', access: 'all' },
      { to: '/participants', label: 'Participants', access: 'researcher' },
      { to: '/entonnoir', label: 'Entonnoir', access: 'researcher' },
      { to: '/liste-attente', label: 'Liste d’attente', access: 'researcher' },
    ],
  },
  {
    title: 'Analyse',
    items: [
      { to: '/parcours', label: 'Parcours', access: 'researcher' },
      { to: '/h1', label: 'H1', access: 'researcher' },
      { to: '/h2', label: 'H2', access: 'researcher' },
      { to: '/defis', label: 'Défis', access: 'researcher' },
      { to: '/exports', label: 'Exports', access: 'researcher' },
    ],
  },
  {
    title: 'Gestion',
    items: [
      { to: '/etude', label: 'Étude', access: 'researcher' },
      { to: '/moderation', label: 'Modération', access: 'researcher' },
      { to: '/retours', label: 'Retours', access: 'any' },
      { to: '/technique', label: 'Technique', access: 'technical' },
      { to: '/parametres', label: 'Paramètres', access: 'all' },
    ],
  },
];

function Shell() {
  const roles = useAdminRoles();
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggle } = useAdminTheme();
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

  const navLinkClass = (to: string): string | undefined =>
    location.pathname === to || (to !== '/' && location.pathname.startsWith(`${to}/`))
      ? 'is-active'
      : undefined;

  return (
    <div className="mv admin-shell" data-theme={theme}>
      <a className="skip-link" href="#main-content">
        Aller au contenu principal
      </a>
      {IS_DEMO ? (
        <p className="demo-banner" role="note">
          <strong>Données fictives.</strong> Aucune donnée réelle ; les actions ne sont pas
          conservées.
        </p>
      ) : null}
      <header className="admin-top">
        <Link to="/" className="admin-brand">
          <MyrteFlower size={30} />
          <span>
            Myrte <small>Administration</small>
          </span>
        </Link>
        <nav className="admin-nav" aria-label="Administration Myrte">
          {navGroups
            .map((group) => ({
              ...group,
              items: group.items.filter(
                (item) =>
                  item.access === 'all' ||
                  (item.access === 'researcher' && researcher) ||
                  (item.access === 'any' && (researcher || technical)) ||
                  (item.access === 'technical' && technical),
              ),
            }))
            .filter((group) => group.items.length > 0)
            .map((group) => (
              <div
                key={group.title}
                className="admin-nav-group"
                role="group"
                aria-label={group.title}
              >
                <span className="admin-nav-title" aria-hidden="true">
                  {group.title}
                </span>
                {group.items.map((item) => (
                  <Link key={item.to} to={item.to} className={navLinkClass(item.to)} viewTransition>
                    {item.label}
                  </Link>
                ))}
              </div>
            ))}
        </nav>
        <div className="admin-top-actions">
          <button
            type="button"
            className="iconbtn"
            onClick={toggle}
            aria-label={theme === 'dark' ? 'Passer en thème clair' : 'Passer en thème sombre'}
          >
            {theme === 'dark' ? (
              <SunIcon className="ic" size={18} />
            ) : (
              <MoonIcon className="ic" size={18} />
            )}
          </button>
          <button
            type="button"
            className="btn line"
            onClick={() => void onSignOut()}
            disabled={signingOut}
          >
            {signingOut ? 'Déconnexion…' : 'Se déconnecter'}
          </button>
        </div>
      </header>
      <main id="main-content" className="admin-main">
        {signOutError ? <p role="alert">{signOutError}</p> : null}
        <div key={location.pathname} className="m-rise admin-page">
          <Outlet />
        </div>
      </main>
    </div>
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
        path: '/entonnoir',
        element: (
          <AdminRoleGate role="researcher_admin">
            <FunnelPage />
          </AdminRoleGate>
        ),
      },
      {
        path: '/parcours',
        element: (
          <AdminRoleGate role="researcher_admin">
            <ParcoursPage />
          </AdminRoleGate>
        ),
      },
      {
        path: '/defis',
        element: (
          <AdminRoleGate role="researcher_admin">
            <ChallengesPage />
          </AdminRoleGate>
        ),
      },
      {
        path: '/moderation',
        element: (
          <AdminRoleGate role="researcher_admin">
            <ModerationPage />
          </AdminRoleGate>
        ),
      },
      {
        path: '/liste-attente',
        element: (
          <AdminRoleGate role="researcher_admin">
            <WaitlistPage />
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
      {
        path: '/retours',
        element: (
          <AdminRoleGate role={['researcher_admin', 'technical_admin']}>
            <FeedbackTriagePage />
          </AdminRoleGate>
        ),
      },
      {
        path: '/parametres',
        element: (
          <AdminRoleGate role={['researcher_admin', 'technical_admin']}>
            <AdminSettingsPage />
          </AdminRoleGate>
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
