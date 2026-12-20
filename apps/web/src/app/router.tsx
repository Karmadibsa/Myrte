import { useState } from 'react';
import { InstallGate } from './InstallGate';
import { installGateNeeded, readInstallEnv } from './install-gate';
import { useInstalledOpening } from './useInstalledOpening';
import { createBrowserRouter, Link, Navigate, Outlet, useLocation } from 'react-router';
import { BugIcon, MyrteFlower, UndoProvider } from '@myrte/ui';
import { BASE_PATH } from '../lib/base-path';
import { useAuth } from '../auth/AuthProvider';
import { RequireAuth } from '../auth/RequireAuth';
import { RequireOnboardingComplete, RequireOnboardingPending } from '../auth/OnboardingGate';
import { SignInPage } from '../pages/SignInPage';
import { SignUpPage } from '../pages/SignUpPage';
import { WelcomePage } from '../pages/WelcomePage';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { UpdatePasswordPage } from '../pages/UpdatePasswordPage';
import { WaitlistLeavePage } from '../pages/WaitlistLeavePage';
import { OnboardingPage } from '../pages/OnboardingPage';
import { WeekPage } from '../pages/WeekPage';
import { WeeklyReviewsPage } from '../pages/WeeklyReviewsPage';
import { TrendsPage } from '../pages/TrendsPage';
import { CircleFeedPage } from '../circle-feed/CircleFeedPage';
import { CirclePage } from '../pages/CirclePage';
import { SessionPage } from '../pages/SessionPage';
import { HistoryPage } from '../pages/HistoryPage';
import { HomePage } from '../pages/HomePage';
import { SessionEditPage } from '../pages/SessionEditPage';
import { SpontaneousSessionPage } from '../pages/SpontaneousSessionPage';
import { RelationPage } from '../pages/RelationPage';
import { PrivacySettingsPage } from '../pages/PrivacySettingsPage';
import { NotificationSettingsPage } from '../pages/NotificationSettingsPage';
import { BODY_METRICS_ENABLED } from '../body-metrics/enabled';
import { BodyMetricsPage } from '../pages/BodyMetricsPage';
import { BilanPage } from '../pages/BilanPage';
import { StudyPage } from '../pages/StudyPage';
import { StudyQuestionnairePage } from '../pages/StudyQuestionnairePage';
import { GoalsPage } from '../pages/GoalsPage';
import { DataSettingsPage } from '../pages/DataSettingsPage';
import { DisplaySettingsPage } from '../pages/DisplaySettingsPage';
import { DesignBoardPage } from '../pages/DesignBoardPage';
import { ProfilePage } from '../pages/ProfilePage';
import { SettingsHubPage } from '../pages/SettingsHubPage';
import { ActivitiesSettingsPage } from '../pages/ActivitiesSettingsPage';
import { HelpPage } from '../pages/HelpPage';
import { LegalNoticePage } from '../pages/LegalNoticePage';
import { PrivacyPolicyPage } from '../pages/PrivacyPolicyPage';
import { TermsPage } from '../pages/TermsPage';
import { ElementPicker } from '../feedback/ElementPicker';
import { WebBugIdeaModal } from '../feedback/WebBugIdeaModal';
import { OfflineSyncStatus } from '../offline/OfflineSyncStatus';
import { PwaUpdatePrompt } from '../offline/PwaUpdatePrompt';
import { StudyOfferFirst } from '../study/StudyOfferFirst';
import { StudyWelcomePage } from '../pages/StudyWelcomePage';
import { StudyGate } from '../study/StudyGate';
import { AppNavigation } from './AppNavigation';
import { useWebTheme } from './useWebTheme';

function Shell() {
  const theme = useWebTheme();
  const { user } = useAuth();
  const location = useLocation();
  useInstalledOpening();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const [pickedPath, setPickedPath] = useState<string | null>(null);
  // One question per screen: menu and footer would only take room away.
  const focused = location.pathname === '/etude/questionnaire';
  // Pas de menu avant la fin de l'inscription (étapes 1 et 2) ; le pied de page légal reste.
  const arriving = ['/bienvenue/etude', '/onboarding'].includes(location.pathname);

  return (
    <div className="mv web-shell" data-theme={theme}>
      <UndoProvider>
        <a className="skip-link" href="#main-content">
          Aller au contenu principal
        </a>
        <header className="web-top m-scroll-settle">
          <div className="web-top-row">
            <Link to="/accueil" className="web-brand">
              <MyrteFlower size={30} />
              <span>Myrte</span>
            </Link>
            <div className="web-top-actions">
              {user ? (
                <button
                  type="button"
                  className="web-bug-btn"
                  onClick={() => {
                    setPickedPath(null);
                    setPicking(true);
                  }}
                >
                  <BugIcon className="ic" size={16} />
                  Bug ou idée ?
                </button>
              ) : null}
            </div>
          </div>
          {focused || arriving ? null : <AppNavigation />}
        </header>
        {picking ? (
          <ElementPicker
            routePath={location.pathname}
            onPick={(path) => {
              setPickedPath(path);
              setPicking(false);
              setFeedbackOpen(true);
            }}
            onCancel={() => setPicking(false)}
          />
        ) : null}
        <WebBugIdeaModal
          open={feedbackOpen}
          elementPath={pickedPath}
          routePath={location.pathname}
          onClose={() => setFeedbackOpen(false)}
        />
        <main id="main-content" className="web-main" tabIndex={-1}>
          <PwaUpdatePrompt />
          <OfflineSyncStatus />
          {installGateNeeded(readInstallEnv(location.pathname)) ? <InstallGate /> : <Outlet />}
        </main>
        {focused ? null : (
          <footer className="web-foot" aria-label="Informations légales">
            <nav aria-label="Liens légaux">
              <Link to="/mentions-legales">Mentions légales</Link>
              <Link to="/confidentialite">Confidentialité</Link>
              <Link to="/cgu">CGU</Link>
              <Link to="/aide">Aide</Link>
            </nav>
          </footer>
        )}
      </UndoProvider>
    </div>
  );
}

function NotFoundPage() {
  return (
    <section aria-labelledby="not-found-title">
      <h1 id="not-found-title">Page introuvable</h1>
      <p>Cette adresse ne correspond à aucune page de Myrte.</p>
      <p>
        <Link to="/accueil">Retourner à l’accueil</Link>
        {' · '}
        <Link to="/aide">Consulter l’aide</Link>
      </p>
    </section>
  );
}

export const router = createBrowserRouter(
  [
    { path: '/', element: <Navigate to="/accueil" replace /> },
    {
      element: <Shell />,
      children: [
        { path: '/connexion', element: <SignInPage /> },
        { path: '/bienvenue', element: <WelcomePage /> },
        { path: '/inscription', element: <SignUpPage /> },
        { path: '/mot-de-passe-oublie', element: <ForgotPasswordPage /> },
        { path: '/nouveau-mot-de-passe', element: <UpdatePasswordPage /> },
        { path: '/liste-attente/quitter', element: <WaitlistLeavePage /> },
        {
          element: <RequireAuth />,
          children: [
            {
              element: <RequireOnboardingPending />,
              children: [
                {
                  element: <StudyOfferFirst />,
                  children: [{ path: '/onboarding', element: <OnboardingPage /> }],
                },
              ],
            },
            // L'étude est proposée avant le profil : l'écran reste hors des garde-fous de profil.
            { path: '/bienvenue/etude', element: <StudyWelcomePage /> },
            {
              element: <RequireOnboardingComplete />,
              children: [
                {
                  element: <StudyGate />,
                  children: [
                    { path: '/accueil', element: <HomePage /> },
                    { path: '/semaine', element: <WeekPage /> },
                    { path: '/seances/spontanee', element: <SpontaneousSessionPage /> },
                    { path: '/seances/:sessionId', element: <SessionPage /> },
                    { path: '/seances/:sessionId/modifier', element: <SessionEditPage /> },
                    { path: '/suivi', element: <BilanPage /> },
                    { path: '/suivi/historique', element: <HistoryPage /> },
                    { path: '/suivi/bilans', element: <WeeklyReviewsPage /> },
                    { path: '/suivi/tendances', element: <TrendsPage /> },
                    { path: '/cercle', element: <CirclePage /> },
                    { path: '/cercle/fil', element: <CircleFeedPage /> },
                    { path: '/cercle/:relationId', element: <RelationPage /> },
                    { path: '/reglages', element: <SettingsHubPage /> },
                    { path: '/profil', element: <ProfilePage /> },
                    ...(BODY_METRICS_ENABLED
                      ? [{ path: '/profil/poids', element: <BodyMetricsPage /> }]
                      : []),
                    { path: '/parametres/activites', element: <ActivitiesSettingsPage /> },
                    { path: '/parametres/confidentialite', element: <PrivacySettingsPage /> },
                    { path: '/parametres/notifications', element: <NotificationSettingsPage /> },
                    { path: '/parametres/donnees', element: <DataSettingsPage /> },
                    { path: '/parametres/affichage', element: <DisplaySettingsPage /> },
                    { path: '/etude', element: <StudyPage /> },
                    { path: '/etude/questionnaire', element: <StudyQuestionnairePage /> },
                    { path: '/objectifs', element: <GoalsPage /> },
                    // Design board: for critique in dev and preview builds only, never in production.
                    ...(import.meta.env.DEV || import.meta.env.VITE_ENABLE_DESIGN_BOARD === 'true'
                      ? [{ path: '/planche', element: <DesignBoardPage /> }]
                      : []),
                  ],
                },
              ],
            },
          ],
        },
        { path: '/aide', element: <HelpPage /> },
        { path: '/mentions-legales', element: <LegalNoticePage /> },
        { path: '/confidentialite', element: <PrivacyPolicyPage /> },
        { path: '/cgu', element: <TermsPage /> },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ],
  BASE_PATH ? { basename: BASE_PATH } : {},
);
