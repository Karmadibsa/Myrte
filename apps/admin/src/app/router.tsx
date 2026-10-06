import { createBrowserRouter, Link, Outlet } from 'react-router';
import { AdminAal2Gate } from '../auth/AdminAal2Gate';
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

function Shell() {
  return <main id="main-content">
    <nav aria-label="Administration Myrte">
      <Link to="/">Vue d’ensemble</Link>{' · '}
      <Link to="/participants">Participants</Link>{' · '}
      <Link to="/h1">H1</Link>{' · '}
      <Link to="/h2">H2</Link>{' · '}
      <Link to="/etude">Étude</Link>{' · '}
      <Link to="/technique">Technique</Link>{' · '}
      <Link to="/exports">Exports</Link>
    </nav>
    <Outlet />
  </main>;
}

export const router = createBrowserRouter([
  { path: '/connexion', element: <SignInPage /> },
  { path: '/mfa', element: <MfaPage /> },
  {
    element: <AdminAal2Gate><Shell /></AdminAal2Gate>,
    children: [
      { path: '/', element: <OverviewPage /> },
      { path: '/participants', element: <ParticipantsPage /> },
      { path: '/participants/:participantCode', element: <ParticipantPage /> },
      { path: '/h1', element: <H1Page /> },
      { path: '/h2', element: <H2Page /> },
      { path: '/etude', element: <StudyAdminPage /> },
      { path: '/technique', element: <TechnicalPage /> },
      { path: '/exports', element: <ExportsPage /> },
      { path: '/parametres', element: <AdminSettingsPage /> },
    ],
  },
]);
