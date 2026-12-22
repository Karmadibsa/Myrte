import { useEffect, useRef, useState, type JSX } from 'react';
import { createBrowserRouter, Link, Outlet, useLocation, useNavigate } from 'react-router';
import { signOut } from '@myrte/database';
import {
  AwardIcon,
  BarChartIcon,
  CalendarCheckIcon,
  ChevronDownIcon,
  ClockIcon,
  CompassIcon,
  DownloadIcon,
  FilterIcon,
  HeartHandshakeIcon,
  LogOutIcon,
  MessageSquareIcon,
  MonitorIcon,
  MoonIcon,
  MyrteFlower,
  ShieldCheckIcon,
  SlidersIcon,
  SunIcon,
  TargetIcon,
  TrendingUpIcon,
  UsersIcon,
  XIcon,
} from '@myrte/ui';
import { IS_DEMO, supabase } from '../lib/supabase';
import { useAdminTheme } from './useAdminTheme';
import { Page } from '../ui/Page';
import { AdminAal2Gate, AdminRoleGate, useAdminRoles } from '../auth/AdminAal2Gate';
import { SignInPage } from '../pages/SignInPage';
import { MfaPage } from '../pages/MfaPage';
import { OverviewPage } from '../pages/OverviewPage';
import { ParticipantsPage } from '../pages/ParticipantsPage';
import { ParticipantPage } from '../pages/ParticipantPage';
import { FunnelPage } from '../pages/FunnelPage';
import { H1Page } from '../pages/H1Page';
import { ParcoursPage } from '../pages/ParcoursPage';
import { EvolutionPage } from '../pages/EvolutionPage';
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
type NavItem = {
  to: string;
  label: string;
  access: NavAccess;
  Icon: (props: { className?: string; size?: number }) => JSX.Element;
};
const navGroups: ReadonlyArray<{ title: string; items: ReadonlyArray<NavItem> }> = [
  {
    title: 'Suivre',
    items: [
      { to: '/', label: 'Accueil', access: 'all', Icon: CompassIcon },
      { to: '/participants', label: 'Participants', access: 'researcher', Icon: UsersIcon },
      { to: '/entonnoir', label: 'Entonnoir', access: 'researcher', Icon: FilterIcon },
      { to: '/etude', label: 'Entretiens', access: 'researcher', Icon: CalendarCheckIcon },
    ],
  },
  {
    title: 'Comprendre',
    items: [
      { to: '/h1', label: 'H1 · Imprévus', access: 'researcher', Icon: TargetIcon },
      {
        to: '/h2',
        label: 'H2 · Soutien social',
        access: 'researcher',
        Icon: HeartHandshakeIcon,
      },
      { to: '/parcours', label: 'Du prévu au réel', access: 'researcher', Icon: TrendingUpIcon },
      {
        to: '/evolution',
        label: 'Réponses dans le temps',
        access: 'researcher',
        Icon: BarChartIcon,
      },
      { to: '/exports', label: 'Exports', access: 'researcher', Icon: DownloadIcon },
    ],
  },
  {
    title: 'Gérer',
    items: [
      { to: '/liste-attente', label: 'Liste d’attente', access: 'researcher', Icon: ClockIcon },
      { to: '/moderation', label: 'Modération', access: 'researcher', Icon: ShieldCheckIcon },
      { to: '/defis', label: 'Défis', access: 'researcher', Icon: AwardIcon },
      { to: '/retours', label: 'Retours', access: 'any', Icon: MessageSquareIcon },
      { to: '/technique', label: 'Technique', access: 'technical', Icon: MonitorIcon },
      { to: '/parametres', label: 'Paramètres', access: 'all', Icon: SlidersIcon },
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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const researcher = roles.includes('researcher_admin');
  const technical = roles.includes('technical_admin');

  useEffect(() => setMenuOpen(false), [location.pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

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

  const isCurrent = (to: string): boolean =>
    location.pathname === to || (to !== '/' && location.pathname.startsWith(`${to}/`));
  const visibleGroups = navGroups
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
    .filter((group) => group.items.length > 0);
  const currentLabel = visibleGroups
    .flatMap((group) => group.items)
    .find((item) => isCurrent(item.to))?.label;

  return (
    <div className="mv admin-shell" data-theme={theme}>
      <a className="skip-link" href="#main-content">
        Aller au contenu principal
      </a>
      {IS_DEMO ? (
        <aside className="demo-banner" aria-label="Démonstration">
          <strong>Données fictives.</strong> Rien n’est enregistré.
        </aside>
      ) : null}
      <div className="admin-frame">
        <header className="admin-side" data-open={menuOpen}>
          <div className="admin-side-head">
            <Link to="/" className="admin-brand">
              <MyrteFlower size={30} />
              <span>
                Myrte <small>Administration</small>
              </span>
            </Link>
            <button
              ref={menuButtonRef}
              type="button"
              className="btn line admin-menu-btn"
              aria-expanded={menuOpen}
              aria-controls="admin-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="admin-menu-current">{currentLabel ?? 'Menu'}</span>
              <span className="sr-only">
                {menuOpen ? ' : fermer le menu' : ' : ouvrir le menu'}
              </span>
              {menuOpen ? (
                <XIcon className="ic" size={18} />
              ) : (
                <ChevronDownIcon className="ic" size={18} />
              )}
            </button>
          </div>
          <div id="admin-menu" className="admin-menu">
            <nav className="admin-nav" aria-label="Administration Myrte">
              {visibleGroups.map((group) => (
                <div
                  key={group.title}
                  className="admin-nav-group"
                  role="group"
                  aria-label={group.title}
                >
                  <span className="admin-nav-title" aria-hidden="true">
                    {group.title}
                  </span>
                  {group.items.map(({ to, label, Icon }) => (
                    <Link
                      key={to}
                      to={to}
                      className={isCurrent(to) ? 'is-active' : undefined}
                      aria-current={isCurrent(to) ? 'page' : undefined}
                      viewTransition
                    >
                      <Icon className="ic" size={18} />
                      {label}
                    </Link>
                  ))}
                </div>
              ))}
            </nav>
            <div className="admin-side-foot">
              <button type="button" className="admin-foot-btn" onClick={toggle}>
                {theme === 'dark' ? (
                  <SunIcon className="ic" size={18} />
                ) : (
                  <MoonIcon className="ic" size={18} />
                )}
                {theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
              </button>
              <button
                type="button"
                className="admin-foot-btn"
                onClick={() => void onSignOut()}
                disabled={signingOut}
              >
                <LogOutIcon className="ic" size={18} />
                {signingOut ? 'Déconnexion…' : 'Se déconnecter'}
              </button>
            </div>
          </div>
        </header>
        <main id="main-content" className="admin-main">
          {signOutError ? <p role="alert">{signOutError}</p> : null}
          <div key={location.pathname} className="m-rise admin-page">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

function NotFoundPage() {
  return (
    <Page
      id="admin-not-found-title"
      title="Page introuvable"
      lead="Cette adresse ne correspond à aucune page de l’administration Myrte."
    >
      <p>
        <Link to="/">Retourner à l’accueil de l’administration</Link>
      </p>
    </Page>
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
        path: '/evolution',
        element: (
          <AdminRoleGate role="researcher_admin">
            <EvolutionPage />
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
