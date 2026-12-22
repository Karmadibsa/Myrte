import { lazy, Suspense, useEffect, useState } from 'react';
import { InstallGate } from './InstallGate';
import { installGateNeeded, readInstallEnv } from './install-gate';
import { useInstalledOpening } from './useInstalledOpening';
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router';
import { Link } from './Link';
import { BugIcon, MyrteFlower, UndoProvider } from '@myrte/ui';
import { BASE_PATH } from '../lib/base-path';
import { useAuth } from '../auth/AuthProvider';
import { RequireAuth } from '../auth/RequireAuth';
import { RequireOnboardingComplete, RequireOnboardingPending } from '../auth/OnboardingGate';
import { SignInPage } from '../pages/SignInPage';
import { BODY_METRICS_ENABLED } from '../body-metrics/enabled';
import { ElementPicker } from '../feedback/ElementPicker';
import { WebBugIdeaModal } from '../feedback/WebBugIdeaModal';
import { PwaUpdatePrompt } from '../offline/PwaUpdatePrompt';
import { StudyOfferFirst } from '../study/StudyOfferFirst';
import { StudyGate } from '../study/StudyGate';
import { AppNavigation } from './AppNavigation';
import { pages, prefetchMainTabs } from './pages';
import { ScreenLoadError } from './ScreenLoadError';
import { useWebTheme } from './useWebTheme';

/* La synchronisation hors ligne embarque les règles de validation : elle arrive juste après le
   premier affichage. Si ce fichier manque, la file reste sur l'appareil et repart à la prochaine
   ouverture. */
const OfflineSyncStatus = lazy(() =>
  import('../offline/OfflineSyncStatus')
    .then((m) => ({ default: m.OfflineSyncStatus }))
    .catch(() => ({ default: () => null })),
);

function Shell() {
  const theme = useWebTheme();
  const { user } = useAuth();
  const location = useLocation();
  useInstalledOpening();
  const signedIn = Boolean(user);
  useEffect(() => {
    if (signedIn) prefetchMainTabs();
  }, [signedIn]);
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
          {/* Une fois connecté, on sait où l'on est : le logo seul, et rien du tout sur téléphone
              quand les pages de la rubrique prennent sa place. */}
          <Link to="/accueil" className="web-brand" aria-label="Myrte, accueil">
            <MyrteFlower size={30} />
            {user ? null : <span>Myrte</span>}
          </Link>
          {focused || arriving ? null : <AppNavigation />}
          {user ? (
            <button
              type="button"
              className="web-bug-btn"
              aria-label="Bug ou idée ?"
              onClick={() => {
                setPickedPath(null);
                setPicking(true);
              }}
            >
              <BugIcon className="ic" size={16} />
              <span className="web-bug-long">Bug ou idée ?</span>
              <span className="web-bug-short">Idée ?</span>
            </button>
          ) : null}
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
          {user ? (
            <Suspense fallback={null}>
              <OfflineSyncStatus />
            </Suspense>
          ) : null}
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
        {/* Les tiroirs s'ouvrent ici, hors de l'écran, pour couvrir aussi la barre d'onglets. */}
        <div id="mv-sheet-host" />
      </UndoProvider>
    </div>
  );
}

function NotFoundPage() {
  return (
    <section className="ak-page" aria-labelledby="not-found-title">
      <header className="ak-head">
        <h1 id="not-found-title" className="h1">
          Page introuvable
        </h1>
        <p className="lead">Cette adresse ne correspond à aucune page de Myrte.</p>
      </header>
      <div className="ak-actions">
        <Link className="btn now big" to="/accueil">
          Retourner à l’accueil
        </Link>
        <Link className="btn soft big" to="/aide">
          Consulter l’aide
        </Link>
      </div>
    </section>
  );
}

export const router = createBrowserRouter(
  [
    { path: '/', element: <Navigate to="/accueil" replace /> },
    {
      element: <Shell />,
      HydrateFallback: () => null, // premier écran en cours de chargement : rien ne clignote
      children: [
        {
          errorElement: <ScreenLoadError />,
          children: [
            // Chargée d'emblée : la déconnexion doit y mener sans attente, sinon la garde d'accès
            // garde l'écran quitté comme destination du compte suivant.
            { path: '/connexion', element: <SignInPage /> },
            { path: '/bienvenue', lazy: pages.WelcomePage },
            { path: '/inscription', lazy: pages.SignUpPage },
            { path: '/mot-de-passe-oublie', lazy: pages.ForgotPasswordPage },
            { path: '/nouveau-mot-de-passe', lazy: pages.UpdatePasswordPage },
            { path: '/liste-attente/quitter', lazy: pages.WaitlistLeavePage },
            {
              element: <RequireAuth />,
              children: [
                {
                  element: <RequireOnboardingPending />,
                  children: [
                    {
                      element: <StudyOfferFirst />,
                      children: [{ path: '/onboarding', lazy: pages.OnboardingPage }],
                    },
                  ],
                },
                // L'étude est proposée avant le profil : l'écran reste hors des garde-fous de profil.
                { path: '/bienvenue/etude', lazy: pages.StudyWelcomePage },
                {
                  element: <RequireOnboardingComplete />,
                  children: [
                    {
                      element: <StudyGate />,
                      children: [
                        { path: '/accueil', lazy: pages.HomePage },
                        { path: '/semaine', lazy: pages.WeekPage },
                        { path: '/seances/spontanee', lazy: pages.SpontaneousSessionPage },
                        { path: '/seances/:sessionId', lazy: pages.SessionPage },
                        { path: '/seances/:sessionId/modifier', lazy: pages.SessionEditPage },
                        { path: '/suivi', lazy: pages.BilanPage },
                        { path: '/suivi/historique', lazy: pages.HistoryPage },
                        { path: '/suivi/bilans', lazy: pages.WeeklyReviewsPage },
                        { path: '/suivi/tendances', lazy: pages.TrendsPage },
                        { path: '/cercle', lazy: pages.CirclePage },
                        { path: '/cercle/fil', lazy: pages.CircleFeedPage },
                        { path: '/cercle/:relationId', lazy: pages.RelationPage },
                        { path: '/reglages', lazy: pages.SettingsHubPage },
                        { path: '/profil', lazy: pages.ProfilePage },
                        ...(BODY_METRICS_ENABLED
                          ? [{ path: '/profil/poids', lazy: pages.BodyMetricsPage }]
                          : []),
                        { path: '/parametres/activites', lazy: pages.ActivitiesSettingsPage },
                        { path: '/parametres/confidentialite', lazy: pages.PrivacySettingsPage },
                        { path: '/parametres/notifications', lazy: pages.NotificationSettingsPage },
                        { path: '/parametres/donnees', lazy: pages.DataSettingsPage },
                        { path: '/parametres/affichage', lazy: pages.DisplaySettingsPage },
                        { path: '/etude', lazy: pages.StudyPage },
                        { path: '/etude/questionnaire', lazy: pages.StudyQuestionnairePage },
                        { path: '/objectifs', lazy: pages.GoalsPage },
                        // Design board: for critique in dev and preview builds only, never in production.
                        ...(import.meta.env.DEV ||
                        import.meta.env.VITE_ENABLE_DESIGN_BOARD === 'true'
                          ? [{ path: '/planche', lazy: pages.DesignBoardPage }]
                          : []),
                      ],
                    },
                  ],
                },
              ],
            },
            { path: '/aide', lazy: pages.HelpPage },
            { path: '/mentions-legales', lazy: pages.LegalNoticePage },
            { path: '/confidentialite', lazy: pages.PrivacyPolicyPage },
            { path: '/cgu', lazy: pages.TermsPage },
            { path: '*', element: <NotFoundPage /> },
          ],
        },
      ],
    },
  ],
  BASE_PATH ? { basename: BASE_PATH } : {},
);
