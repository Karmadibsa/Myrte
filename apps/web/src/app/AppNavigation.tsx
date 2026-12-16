import { NavLink, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider';

// Functional route access only. Claude will decide the final responsive
// hierarchy, menu presentation and design system after the Codex review.
const links = [
  { to: '/accueil', label: 'Accueil' },
  { to: '/semaine', label: 'Ma semaine' },
  { to: '/seances/spontanee', label: 'Activité spontanée' },
  { to: '/suivi/historique', label: 'Historique' },
  { to: '/suivi/bilans', label: 'Bilans' },
  { to: '/suivi/tendances', label: 'Tendances' },
  { to: '/cercle', label: 'Cercle' },
  { to: '/profil', label: 'Profil' },
  { to: '/parametres/activites', label: 'Mes activités' },
  { to: '/parametres/confidentialite', label: 'Confidentialité' },
  { to: '/parametres/notifications', label: 'Notifications' },
  { to: '/parametres/donnees', label: 'Mes données' },
  { to: '/etude', label: 'Étude' },
  { to: '/aide', label: 'Aide' },
] as const;

const publicRoutes = new Set([
  '/connexion',
  '/inscription',
  '/mot-de-passe-oublie',
  '/nouveau-mot-de-passe',
  '/onboarding',
]);

export function AppNavigation() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (!user || publicRoutes.has(pathname)) return null;

  return (
    <nav className="web-nav" aria-label="Navigation principale">
      <ul>
        {links.map((link) => (
          <li key={link.to}>
            <NavLink
              to={link.to}
              end={link.to === '/accueil'}
              className={({ isActive }) => (isActive ? 'is-active' : undefined)}
            >
              {link.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
