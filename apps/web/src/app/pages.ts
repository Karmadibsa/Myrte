/* Un écran = un fichier chargé à la demande : le premier affichage ne télécharge que l'écran ouvert.
   Le service worker garde ensuite tous les écrans pour l'usage hors ligne.
   Le budget est vérifié en CI (scripts/check-bundle-budget.mjs). */
export const pages = {
  SignUpPage: () => import('../pages/SignUpPage').then((m) => ({ Component: m.SignUpPage })),
  WelcomePage: () => import('../pages/WelcomePage').then((m) => ({ Component: m.WelcomePage })),
  ForgotPasswordPage: () =>
    import('../pages/ForgotPasswordPage').then((m) => ({ Component: m.ForgotPasswordPage })),
  UpdatePasswordPage: () =>
    import('../pages/UpdatePasswordPage').then((m) => ({ Component: m.UpdatePasswordPage })),
  WaitlistLeavePage: () =>
    import('../pages/WaitlistLeavePage').then((m) => ({ Component: m.WaitlistLeavePage })),
  OnboardingPage: () =>
    import('../pages/OnboardingPage').then((m) => ({ Component: m.OnboardingPage })),
  WeekPage: () => import('../pages/WeekPage').then((m) => ({ Component: m.WeekPage })),
  WeeklyReviewsPage: () =>
    import('../pages/WeeklyReviewsPage').then((m) => ({ Component: m.WeeklyReviewsPage })),
  TrendsPage: () => import('../pages/TrendsPage').then((m) => ({ Component: m.TrendsPage })),
  CircleFeedPage: () =>
    import('../circle-feed/CircleFeedPage').then((m) => ({ Component: m.CircleFeedPage })),
  CirclePage: () => import('../pages/CirclePage').then((m) => ({ Component: m.CirclePage })),
  SessionPage: () => import('../pages/SessionPage').then((m) => ({ Component: m.SessionPage })),
  HistoryPage: () => import('../pages/HistoryPage').then((m) => ({ Component: m.HistoryPage })),
  HomePage: () => import('../pages/HomePage').then((m) => ({ Component: m.HomePage })),
  SessionEditPage: () =>
    import('../pages/SessionEditPage').then((m) => ({ Component: m.SessionEditPage })),
  SpontaneousSessionPage: () =>
    import('../pages/SpontaneousSessionPage').then((m) => ({
      Component: m.SpontaneousSessionPage,
    })),
  RelationPage: () => import('../pages/RelationPage').then((m) => ({ Component: m.RelationPage })),
  PrivacySettingsPage: () =>
    import('../pages/PrivacySettingsPage').then((m) => ({ Component: m.PrivacySettingsPage })),
  NotificationSettingsPage: () =>
    import('../pages/NotificationSettingsPage').then((m) => ({
      Component: m.NotificationSettingsPage,
    })),
  BodyMetricsPage: () =>
    import('../pages/BodyMetricsPage').then((m) => ({ Component: m.BodyMetricsPage })),
  BilanPage: () => import('../pages/BilanPage').then((m) => ({ Component: m.BilanPage })),
  StudyPage: () => import('../pages/StudyPage').then((m) => ({ Component: m.StudyPage })),
  StudyQuestionnairePage: () =>
    import('../pages/StudyQuestionnairePage').then((m) => ({
      Component: m.StudyQuestionnairePage,
    })),
  GoalsPage: () => import('../pages/GoalsPage').then((m) => ({ Component: m.GoalsPage })),
  DataSettingsPage: () =>
    import('../pages/DataSettingsPage').then((m) => ({ Component: m.DataSettingsPage })),
  DisplaySettingsPage: () =>
    import('../pages/DisplaySettingsPage').then((m) => ({ Component: m.DisplaySettingsPage })),
  DesignBoardPage: () =>
    import('../pages/DesignBoardPage').then((m) => ({ Component: m.DesignBoardPage })),
  ProfilePage: () => import('../pages/ProfilePage').then((m) => ({ Component: m.ProfilePage })),
  SettingsHubPage: () =>
    import('../pages/SettingsHubPage').then((m) => ({ Component: m.SettingsHubPage })),
  ActivitiesSettingsPage: () =>
    import('../pages/ActivitiesSettingsPage').then((m) => ({
      Component: m.ActivitiesSettingsPage,
    })),
  HelpPage: () => import('../pages/HelpPage').then((m) => ({ Component: m.HelpPage })),
  LegalNoticePage: () =>
    import('../pages/LegalNoticePage').then((m) => ({ Component: m.LegalNoticePage })),
  PrivacyPolicyPage: () =>
    import('../pages/PrivacyPolicyPage').then((m) => ({ Component: m.PrivacyPolicyPage })),
  TermsPage: () => import('../pages/TermsPage').then((m) => ({ Component: m.TermsPage })),
  StudyWelcomePage: () =>
    import('../pages/StudyWelcomePage').then((m) => ({ Component: m.StudyWelcomePage })),
};

/** Prépare les cinq onglets quand l'appareil est au repos : toucher un onglet reste immédiat. */
export function prefetchMainTabs(): void {
  const run = () => {
    for (const load of [
      pages.HomePage,
      pages.CirclePage,
      pages.GoalsPage,
      pages.BilanPage,
      pages.SettingsHubPage,
    ])
      load().catch(() => undefined); // hors ligne : l'écran sera redemandé au moment du toucher
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 2000);
}
